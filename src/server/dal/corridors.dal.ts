import { and, desc, eq, gte, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { listings } from "@/db/schema/listings";
import { carrierRoutes } from "@/db/schema/carrier-routes";
import { carriers } from "@/db/schema/carriers";
import { PUBLISHED_STATUSES } from "@/lib/corridors";

/**
 * The reads behind the route pages (docs/specs/corridor_pages_spec.md).
 *
 * Permission-blind and public by design: nothing here asks who is calling, so
 * every column selected is one the service may aggregate or the `public`
 * projection may print. No street, postal code, contact, note or photo is
 * selected at all, and the requester's id is selected **only** so the service
 * can count distinct requesters — it never leaves the service.
 */

/** A hard ceiling on one read; a year of requests is far below it. */
const MAX_ROWS = 20_000;
const MAX_TRAJETS = 5_000;

export const corridorsDal = {
  /** Published direct requests since `since`, newest first. */
  async publishedSince(since: Date) {
    return db
      .select({
        id: listings.id,
        reference: listings.reference,
        requesterId: listings.shipperId,
        status: listings.status,
        origin: listings.origin,
        title: listings.title,
        jobKind: listings.jobKind,
        pickupCity: listings.pickupCity,
        pickupCountry: listings.pickupCountry,
        dropoffCity: listings.dropoffCity,
        dropoffCountry: listings.dropoffCountry,
        pickupFrom: listings.pickupFrom,
        pickupUntil: listings.pickupUntil,
        isFlexible: listings.isFlexible,
        weightKg: listings.weightKg,
        movingSurfaceM2: listings.movingSurfaceM2,
        movingVolumeM3: listings.movingVolumeM3,
        budgetCents: listings.budgetCents,
        expiresAt: listings.expiresAt,
        pickupLat: listings.pickupLat,
        pickupLng: listings.pickupLng,
        dropoffLat: listings.dropoffLat,
        dropoffLng: listings.dropoffLng,
      })
      .from(listings)
      .where(
        and(
          eq(listings.origin, "direct"),
          inArray(listings.status, [...PUBLISHED_STATUSES]),
          // Never a bare `Date` inside a raw `sql` template: postgres.js refuses
          // it (CLAUDE.md gotcha 23) — an ISO string with a cast.
          gte(sql`coalesce(${listings.publishedAt}, ${listings.createdAt})`, sql`${since.toISOString()}::timestamptz`)
        )
      )
      .orderBy(desc(sql`coalesce(${listings.publishedAt}, ${listings.createdAt})`))
      .limit(MAX_ROWS);
  },

  /**
   * Trajets a requester may find: active, discoverable (the carrier's own
   * consent, `carriers_on_route_spec.md` §4.2), of an approved carrier, still
   * running. Coordinates and radius only — nothing that names a person.
   */
  async discoverableTrajets(now: Date) {
    return db
      .select({
        carrierId: carrierRoutes.carrierId,
        originLat: carrierRoutes.originLat,
        originLng: carrierRoutes.originLng,
        destinationLat: carrierRoutes.destinationLat,
        destinationLng: carrierRoutes.destinationLng,
        waypoints: carrierRoutes.waypoints,
        radiusKm: carrierRoutes.radiusKm,
      })
      .from(carrierRoutes)
      .innerJoin(carriers, eq(carriers.id, carrierRoutes.carrierId))
      .where(
        and(
          eq(carrierRoutes.isActive, true),
          eq(carrierRoutes.isDiscoverable, true),
          eq(carriers.status, "approved"),
          or(isNull(carrierRoutes.validUntil), gte(carrierRoutes.validUntil, now))
        )
      )
      .limit(MAX_TRAJETS);
  },
};
