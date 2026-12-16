import {
  pgTable,
  text,
  timestamp,
  integer,
  smallint,
  numeric,
  doublePrecision,
  boolean,
  jsonb,
  pgEnum,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { carriers, vehicles } from "./carriers";
import { SIZE_PRESET_IDS } from "@/lib/cargo-size";
import { TRIP_VEHICLE_TYPES } from "@/lib/trip-vehicle";

// ========================================
// Enums
// ========================================
// A trip is a route the carrier already drives, declared so the job board can
// be filtered down to it (carrier_trips_spec.md §1). It is not an offer and not
// a commitment.
//
// It is private to the carrier *unless* they set `isDiscoverable`, in which case
// the people posting jobs it covers may see that the carrier passes by, and
// contact them (carriers_on_route_spec.md §4). Even then the disclosure is the
// carrier plus the trajet's two cities — never an address, a postal code or a
// coordinate.

export const carrierRouteKindEnum = pgEnum("carrier_route_kind", [
  "recurring",
  "occasional",
]);

// ========================================
// Carrier Routes Table
// ========================================

/** A stop on a trajet: the town as the carrier picked it, and its pin. */
export interface RouteWaypoint {
  label: string;
  lat: number;
  lng: number;
}

export const carrierRoutes = pgTable(
  "carrier_routes",
  {
    id: text("id").primaryKey(),
    carrierId: text("carrier_id")
      .notNull()
      .references(() => carriers.id, { onDelete: "cascade" }),

    label: text("label"),
    kind: carrierRouteKindEnum("kind").notNull(),

    // ---- Where it starts ----
    originAddress: text("origin_address").notNull(),
    originCity: text("origin_city").notNull(),
    originPostalCode: text("origin_postal_code").notNull(),
    // Free text, like `addresses.country` — independent of the map, which
    // still only drops a pin inside France (ROADMAP.md §9). Defaulted rather
    // than nullable: every trip declared before this column existed was, in
    // fact, a French trip.
    originCountry: text("origin_country").default("France").notNull(),
    // Not nullable: geography is the whole point, and a trip without
    // coordinates could never be matched against the board.
    originLat: doublePrecision("origin_lat").notNull(),
    originLng: doublePrecision("origin_lng").notNull(),

    // ---- Where it ends ----
    destinationAddress: text("destination_address").notNull(),
    destinationCity: text("destination_city").notNull(),
    destinationPostalCode: text("destination_postal_code").notNull(),
    destinationCountry: text("destination_country").default("France").notNull(),
    destinationLat: doublePrecision("destination_lat").notNull(),
    destinationLng: doublePrecision("destination_lng").notNull(),

    // ---- Stops between the two, in driving order ----
    // Up to `MAX_PATH_POINTS - 2`. A stop bends the corridor: jobs are matched
    // along origin → stops → destination (client_answers_2026_12_13_spec.md §3).
    // Private like the street lines: a requester only ever reads the two ends.
    waypoints: jsonb("waypoints").$type<RouteWaypoint[]>().default([]).notNull(),

    // How far off this trajet the carrier will still take a job: the corridor's
    // half-width, applied to both of a job's endpoints. The board has read it
    // that way since it gained a two-endpoint predicate
    // (board_route_search_spec.md §4), and so does the reverse match.
    radiusKm: integer("radius_km").default(50).notNull(),

    // ---- When: recurring ----
    // ISO weekdays, 1 (Monday) to 7 (Sunday). Empty for an occasional trip.
    // jsonb rather than a Postgres array to match `vehicles.features`; it is
    // never queried element-wise server-side.
    daysOfWeek: jsonb("days_of_week").$type<number[]>().default([]).notNull(),
    validFrom: timestamp("valid_from"),
    validUntil: timestamp("valid_until"),

    // ---- What runs it ----
    vehicleId: text("vehicle_id").references(() => vehicles.id, {
      onDelete: "set null",
    }),
    capacityKg: doublePrecision("capacity_kg"),
    // The free space as a `/create` size preset (T15, 0050). Null excludes
    // nothing, like a null weight (carrier_trip_capacity_size_spec.md).
    capacitySize: text("capacity_size", { enum: SIZE_PRESET_IDS }),
    // What the trip is driven in, and whether it has a tail lift (V15, 0061).
    // Both are shown to the requester on the carrier card; neither locates or
    // names anyone (carriers_on_route_spec.md §4.3).
    vehicleType: text("vehicle_type", { enum: TRIP_VEHICLE_TYPES }),
    tailLift: boolean("tail_lift").default(false).notNull(),
    // Private to the carrier and to the board filter (V19, 0061): how many people
    // run the trip and the largest load in m³. Never projected to a requester.
    driverCount: smallint("driver_count").default(1).notNull(),
    maxVolumeM3: numeric("max_volume_m3", { precision: 6, scale: 2, mode: "number" }),
    // Days between leaving and arriving (V13, 0063): 0 is the same day, null
    // says nothing. Private to the carrier; nothing matches on it.
    arrivalOffsetDays: smallint("arrival_offset_days"),

    // Stored now, consumed by a later cron (carrier_trips_spec.md §9).
    notifyOnMatch: boolean("notify_on_match").default(true).notNull(),
    isActive: boolean("is_active").default(true).notNull(),

    // Consent to be found by the requester whose job runs along this trajet.
    // Distinct from `isActive`, which pauses the carrier's own saved query, and
    // from `notifyOnMatch`, which is about alerting the carrier rather than
    // publishing them. New trajets opt in; the rows that predate the column were
    // declared under a dialog promising « Vous seul le voyez » and were backfilled
    // out (carriers_on_route_spec.md §4.2).
    isDiscoverable: boolean("is_discoverable").default(true).notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("carrier_route_carrier_idx").on(table.carrierId),
    index("carrier_route_active_idx").on(table.isActive),
    index("carrier_route_discoverable_idx").on(
      table.isDiscoverable,
      table.isActive
    ),
  ]
);

// ========================================
// Carrier Route Dates Table
// ========================================
// The "on specific dates" half of the client's ask. A child table rather than a
// JSON column because dates are matched by range.

export const carrierRouteDates = pgTable(
  "carrier_route_dates",
  {
    id: text("id").primaryKey(),
    routeId: text("route_id")
      .notNull()
      .references(() => carrierRoutes.id, { onDelete: "cascade" }),
    date: timestamp("date").notNull(),
  },
  (table) => [
    index("carrier_route_date_route_idx").on(table.routeId),
    unique("carrier_route_date_unique").on(table.routeId, table.date),
  ]
);

// ========================================
// Relations
// ========================================

export const carrierRoutesRelations = relations(
  carrierRoutes,
  ({ one, many }) => ({
    carrier: one(carriers, {
      fields: [carrierRoutes.carrierId],
      references: [carriers.id],
    }),
    vehicle: one(vehicles, {
      fields: [carrierRoutes.vehicleId],
      references: [vehicles.id],
    }),
    dates: many(carrierRouteDates),
  })
);

export const carrierRouteDatesRelations = relations(
  carrierRouteDates,
  ({ one }) => ({
    route: one(carrierRoutes, {
      fields: [carrierRouteDates.routeId],
      references: [carrierRoutes.id],
    }),
  })
);

// ========================================
// Type Exports
// ========================================

export type CarrierRoute = typeof carrierRoutes.$inferSelect;
export type InsertCarrierRoute = typeof carrierRoutes.$inferInsert;
export type CarrierRouteDate = typeof carrierRouteDates.$inferSelect;
export type InsertCarrierRouteDate = typeof carrierRouteDates.$inferInsert;
export type CarrierRouteKind = (typeof carrierRouteKindEnum.enumValues)[number];
