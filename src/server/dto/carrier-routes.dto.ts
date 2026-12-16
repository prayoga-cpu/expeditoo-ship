import { z } from "zod";
import { SIZE_PRESET_IDS } from "@/lib/cargo-size";
import { countryCodeFrom, isValidPostalCode } from "@/lib/countries";
import { MAX_PATH_POINTS } from "@/lib/route-corridor";
import { MAX_TRIP_DRIVERS, MAX_TRIP_ARRIVAL_DAYS, MAX_TRIP_VOLUME_M3, TRIP_VEHICLE_TYPES } from "@/lib/trip-vehicle";
import { carrierRouteKindEnum } from "@/db/schema/carrier-routes";

// ========================================
// Carrier Routes DTO
// ========================================
// See docs/specs/carrier_trips_spec.md §4. Every rule below is enforced here
// rather than in the dialog: the API is reachable without the UI.

/** Derived from the enum, never restated (CLAUDE.md gotcha 8). */
export const carrierRouteKindSchema = z.enum(carrierRouteKindEnum.enumValues);

/** A carrier may hold at most this many trips; deleting is the way down. */
export const MAX_ROUTES_PER_CARRIER = 20;

/** A single occasional trip cannot enumerate more dates than this. */
export const MAX_ROUTE_DATES = 60;

// The street line is optional (client feedback 2026-11-06, B03): a trip is
// declared by town and postcode. A pin the caller did not send is looked up from
// them by the service (`carrierRoutesService`), so every stored trip still has
// one and the matching never meets a trip without coordinates.
const endpointSchema = z.object({
  address: z.string().max(300).default(""),
  city: z.string().min(1).max(120),
  // The shape depends on the country, which lives beside the endpoint, so the
  // check is `refineEndpointPostalCodes` below, not a pattern here.
  postalCode: z.string().trim().max(12, "INVALID_POSTAL_CODE"),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

/**
 * A trip's country is an ISO code. The form sends one; a name (« Belgique »)
 * or a row stored before the picker existed (« France ») is read into one, so
 * the stored text and the postal rule below never disagree about the country.
 */
const countrySchema = z
  .string()
  .min(1)
  .max(100)
  .transform((text, ctx) => {
    const code = countryCodeFrom(text);
    if (!code) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_COUNTRY" });
      return z.NEVER;
    }
    return code;
  });

/** Stops between the two ends; the path's cap counts the ends too. */
export const MAX_ROUTE_WAYPOINTS = MAX_PATH_POINTS - 2;

/** A stop always has a pin: it is picked from the place search, never typed. */
const waypointSchema = z.object({
  label: z.string().trim().min(1).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** Two points closer than this are the same stop (≈ 100 m). */
const SAME_PLACE_DEGREES = 0.001;
const samePlace = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.abs(a.lat - b.lat) < SAME_PLACE_DEGREES && Math.abs(a.lng - b.lng) < SAME_PLACE_DEGREES;

const dayOfWeekSchema = z.number().int().min(1).max(7);

const noDuplicates = <T>(values: T[]) => new Set(values).size === values.length;

const baseRouteSchema = z.object({
  label: z.string().max(120).optional(),
  kind: carrierRouteKindSchema,
  origin: endpointSchema,
  // The map is held to this country and the postal code is read in its format
  // (trips_abroad_spec.md).
  originCountry: countrySchema.default("FR"),
  destination: endpointSchema,
  destinationCountry: countrySchema.default("FR"),
  /** Stops in driving order (client_answers_2026_12_13_spec.md §3). */
  waypoints: z.array(waypointSchema).max(MAX_ROUTE_WAYPOINTS).default([]),
  radiusKm: z.number().int().min(1).max(500).default(50),
  /** ISO weekdays; recurring trips only. */
  daysOfWeek: z.array(dayOfWeekSchema).max(7).optional(),
  /** Specific dates; occasional trips only. */
  dates: z.array(z.coerce.date()).max(MAX_ROUTE_DATES).optional(),
  validFrom: z.coerce.date().optional(),
  validUntil: z.coerce.date().optional(),
  vehicleId: z.string().min(1).optional(),
  capacityKg: z.number().positive().max(100_000).optional(),
  /** The free space as a `/create` size preset (T15). */
  capacitySize: z.enum(SIZE_PRESET_IDS).optional(),
  /** What the trip is driven in (V15): little car … truck. Optional. */
  vehicleType: z.enum(TRIP_VEHICLE_TYPES).optional(),
  /** A tail lift on the vehicle (V15). */
  tailLift: z.boolean().default(false),
  /** How many drivers run the trip (V19); private to the carrier. */
  driverCount: z.number().int().min(1).max(MAX_TRIP_DRIVERS).default(1),
  /** The largest load in m³ (V19); private to the carrier. */
  maxVolumeM3: z.number().positive().max(MAX_TRIP_VOLUME_M3).optional(),
  /** Days from leaving to arriving (V13); 0 = the same day. Optional, private. */
  arrivalOffsetDays: z.number().int().min(0).max(MAX_TRIP_ARRIVAL_DAYS).optional(),
  notifyOnMatch: z.boolean().default(true),
  isActive: z.boolean().default(true),
  /**
   * Consent to be listed to the requester whose job runs along this trajet
   * (carriers_on_route_spec.md §4.2). New trajets opt in; the rows that predate
   * the column were declared under « Vous seul le voyez » and the migration
   * backfilled them out.
   */
  isDiscoverable: z.boolean().default(true),
});

/**
 * The kind decides which "when" field is legal, so the two can never both be
 * populated and neither can be empty. Applied to the *resulting* row on PATCH,
 * not to the patch itself — see `updateCarrierRouteSchema`.
 */
function refineKindConsistency(
  value: {
    kind: "recurring" | "occasional";
    daysOfWeek?: number[];
    dates?: Date[];
    validFrom?: Date;
    validUntil?: Date;
  },
  ctx: z.RefinementCtx
) {
  if (value.kind === "recurring") {
    if (!value.daysOfWeek?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["daysOfWeek"],
        message: "RECURRING_REQUIRES_DAYS",
      });
    }
    if (value.dates?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dates"],
        message: "RECURRING_REJECTS_DATES",
      });
    }
  }

  if (value.kind === "occasional") {
    if (!value.dates?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dates"],
        message: "OCCASIONAL_REQUIRES_DATES",
      });
    }
    if (value.daysOfWeek?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["daysOfWeek"],
        message: "OCCASIONAL_REJECTS_DAYS",
      });
    }
  }

  if (value.daysOfWeek && !noDuplicates(value.daysOfWeek)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["daysOfWeek"],
      message: "DUPLICATE_DAYS",
    });
  }

  if (value.dates && !noDuplicates(value.dates.map((d) => d.getTime()))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["dates"],
      message: "DUPLICATE_DATES",
    });
  }

  if (
    value.validFrom &&
    value.validUntil &&
    value.validUntil <= value.validFrom
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["validUntil"],
      message: "INVALID_VALIDITY_WINDOW",
    });
  }
}

/** Each end's postal code in its own country's format; blank where none is known. */
function refineEndpointPostalCodes(
  value: {
    origin: { postalCode: string };
    originCountry: string;
    destination: { postalCode: string };
    destinationCountry: string;
  },
  ctx: z.RefinementCtx
) {
  const ends = [
    ["origin", value.origin, value.originCountry],
    ["destination", value.destination, value.destinationCountry],
  ] as const;
  for (const [key, end, country] of ends) {
    if (!isValidPostalCode(country, end.postalCode)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [key, "postalCode"],
        message: "INVALID_POSTAL_CODE",
      });
    }
  }
}

/**
 * A stop that repeats the one before it, or an end whose pin is known, adds
 * nothing to the path and is refused rather than silently dropped.
 */
function refineWaypoints(
  value: {
    waypoints?: { lat: number; lng: number }[];
    origin: { lat?: number; lng?: number };
    destination: { lat?: number; lng?: number };
  },
  ctx: z.RefinementCtx
) {
  const pinned = (end: { lat?: number; lng?: number }) =>
    end.lat !== undefined && end.lng !== undefined ? { lat: end.lat, lng: end.lng } : null;
  const stops = value.waypoints ?? [];
  const ends = [pinned(value.origin), pinned(value.destination)];
  stops.forEach((stop, index) => {
    const repeats =
      (index > 0 && samePlace(stop, stops[index - 1])) ||
      ends.some((end) => end !== null && samePlace(stop, end));
    if (repeats) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["waypoints", index],
        message: "WAYPOINT_DUPLICATE",
      });
    }
  });
}

export const createCarrierRouteSchema = baseRouteSchema
  .superRefine(refineKindConsistency)
  .superRefine(refineEndpointPostalCodes)
  .superRefine(refineWaypoints);

/**
 * Every field optional, but the merged row still has to satisfy the kind rules.
 * The service merges the patch onto the stored row and runs
 * `createCarrierRouteSchema` over the result, so this schema only has to
 * describe shape.
 */
export const updateCarrierRouteSchema = baseRouteSchema.partial().extend({
  label: z.string().max(120).nullable().optional(),
  vehicleId: z.string().min(1).nullable().optional(),
  capacityKg: z.number().positive().max(100_000).nullable().optional(),
  capacitySize: z.enum(SIZE_PRESET_IDS).nullable().optional(),
  vehicleType: z.enum(TRIP_VEHICLE_TYPES).nullable().optional(),
  maxVolumeM3: z.number().positive().max(MAX_TRIP_VOLUME_M3).nullable().optional(),
  arrivalOffsetDays: z.number().int().min(0).max(MAX_TRIP_ARRIVAL_DAYS).nullable().optional(),
  validFrom: z.coerce.date().nullable().optional(),
  validUntil: z.coerce.date().nullable().optional(),
});

export type CreateCarrierRouteInput = z.infer<typeof createCarrierRouteSchema>;
export type UpdateCarrierRouteInput = z.infer<typeof updateCarrierRouteSchema>;
export type CarrierRouteEndpoint = z.infer<typeof endpointSchema>;
