import {
  pgTable,
  text,
  timestamp,
  integer,
  pgEnum,
  doublePrecision,
  boolean,
  index,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import {
  ISO_WEEKDAYS,
  TIME_SLOTS,
  type IsoWeekday,
  type TimeSlot,
} from "@/lib/availability-window";
import { LOCATION_TYPES } from "@/lib/location-types";
import { JOB_KINDS } from "@/lib/moving";
import type { PickupSpan } from "@/lib/pickup-windows";
import { user } from "./users";

// ========================================
// Enums
// ========================================
// A listing is a transport job, not an item for sale.
// See docs/specs/transport_listing_spec.md.

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "open",
  "awarded",
  "in_progress",
  "completed",
  "cancelled",
  "expired",
  // Appended, not inserted in place — see 0025_scheduled_publish.sql.
  "scheduled",
]);

// How the object is cushioned, stated by the requester so a carrier prices
// handling risk accordingly. Absent means "not stated" — never inferred as
// "unprotected" — matching the `legal_form` convention elsewhere in this
// schema (see docs/specs/carrier_kyc_spec.md).
export const packagingLevelEnum = pgEnum("packaging_level", [
  "protected",
  "boxed",
]);

// The location types (ROADMAP.md §8 Phase A), from the one list the DTO and
// the form read too. `auction_house` was added in 0045, `AFTER 'shop'`.
export const locationTypeEnum = pgEnum("location_type", LOCATION_TYPES);

// Items, or a whole home (0045, client_feedback_2026_10_31_spec.md §2).
export const jobKindEnum = pgEnum("job_kind", JOB_KINDS);

// Marks jobs escalated from Expedion. The bridge itself is Phase B; the column
// exists now because it is part of the target schema (ROADMAP.md §5).
export const listingOriginEnum = pgEnum("listing_origin", [
  "direct",
  "expedion",
]);

// ========================================
// Categories Table
// ========================================

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  image: text("image"),
  parentId: text("parent_id"),
});

// ========================================
// Listings Table (Transport Jobs)
// ========================================

export const listings = pgTable(
  "listings",
  {
    id: text("id").primaryKey(),
    shipperId: text("shipper_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    status: listingStatusEnum("status").default("draft").notNull(),

    // ---- What ----
    jobKind: jobKindEnum("job_kind").default("items").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    lengthCm: doublePrecision("length_cm"),
    widthCm: doublePrecision("width_cm"),
    heightCm: doublePrecision("height_cm"),
    // The tightest height on the way in (a car park, an arch), in cm. Optional:
    // most places have none (client_feedback_2026_11_06_spec.md §A05).
    accessHeightCm: doublePrecision("access_height_cm"),
    quantity: integer("quantity").default(1).notNull(),
    isFragile: boolean("is_fragile").default(false).notNull(),
    needsHelp: boolean("needs_help").default(false).notNull(),
    packagingLevel: packagingLevelEnum("packaging_level"),
    // What the carrier must *do*, beside how the goods already *are* above
    // (0032, cargo_packaging_services_spec.md). `false` = not requested.
    needsProtection: boolean("needs_protection").default(false).notNull(),
    needsPackaging: boolean("needs_packaging").default(false).notNull(),
    // A move's size, as the requester gave it: the home's surface or its
    // volume, exactly one of them, and neither on items. `weight_kg` holds
    // the weight derived from it (0045, spec §2.1).
    movingSurfaceM2: integer("moving_surface_m2"),
    movingVolumeM3: doublePrecision("moving_volume_m3"),

    // ---- Where: pickup ----
    // Nullable: a requester who types the address by hand, with no map pin
    // and no pasted link, can post with no coordinates at all
    // (0030_nullable_pickup_dropoff.sql). `offers.service.ts` refuses to
    // award such a listing rather than writing a null into
    // `shipments.pickup_lat/lng`, which stay NOT NULL — a driver needs a
    // real point to navigate to.
    pickupLat: doublePrecision("pickup_lat"),
    pickupLng: doublePrecision("pickup_lng"),
    pickupAddress: text("pickup_address").notNull(),
    pickupCity: text("pickup_city").notNull(),
    pickupPostalCode: text("pickup_postal_code").notNull(),
    // ISO 3166-1 alpha-2. France unless the requester chose another, or the
    // Expedion quote delivers abroad (0045, spec §6).
    pickupCountry: text("pickup_country").default("FR").notNull(),
    pickupLocationType: locationTypeEnum("pickup_location_type").notNull(),
    pickupFloor: integer("pickup_floor"),
    pickupHasLift: boolean("pickup_has_lift"),
    // Free-text access instructions ("second floor, past the red door") and
    // who the carrier actually calls on arrival — not necessarily the
    // requester. Nullable: an existing row predates the field, and an
    // Expedion-escalated job may carry only whichever of the two the quote had.
    pickupNote: text("pickup_note"),
    pickupContactName: text("pickup_contact_name"),
    pickupContactPhone: text("pickup_contact_phone"),

    // ---- Where: dropoff ----
    dropoffLat: doublePrecision("dropoff_lat"),
    dropoffLng: doublePrecision("dropoff_lng"),
    dropoffAddress: text("dropoff_address").notNull(),
    dropoffCity: text("dropoff_city").notNull(),
    dropoffPostalCode: text("dropoff_postal_code").notNull(),
    dropoffCountry: text("dropoff_country").default("FR").notNull(),
    dropoffLocationType: locationTypeEnum("dropoff_location_type").notNull(),
    dropoffFloor: integer("dropoff_floor"),
    dropoffHasLift: boolean("dropoff_has_lift"),
    dropoffNote: text("dropoff_note"),
    dropoffContactName: text("dropoff_contact_name"),
    dropoffContactPhone: text("dropoff_contact_phone"),

    // ---- When ----
    pickupFrom: timestamp("pickup_from").notNull(),
    pickupUntil: timestamp("pickup_until").notNull(),
    dropoffFrom: timestamp("dropoff_from").notNull(),
    dropoffUntil: timestamp("dropoff_until").notNull(),
    isFlexible: boolean("is_flexible").default(false).notNull(),
    // The budget is the price, with no negotiation (0064, fixed_price_spec.md):
    // an offer is at `budget_cents` or refused, and no counter-price is taken.
    isFixedPrice: boolean("is_fixed_price").default(false).notNull(),
    // The delivery's own answer to « vos dates sont-elles fixes ? » (0055,
    // R12). NULL: it follows `is_flexible`, as every request did before.
    dropoffIsFlexible: boolean("dropoff_is_flexible"),
    // Several precise pickup dates (0055, R14): each one's window, as ISO
    // instants. NULL for the ordinary request; `pickup_from`/`pickup_until`
    // are always the envelope (`src/lib/pickup-windows.ts`).
    pickupWindows: jsonb("pickup_windows").$type<PickupSpan[]>(),
    // Who is there, when, at each end: ISO weekdays (1 = Monday) and times of
    // day. The full set — the default — means "no restriction"; only a
    // flexible request narrows them (0035, request_availability_spec.md).
    pickupDays: jsonb("pickup_days")
      .$type<IsoWeekday[]>()
      .default([...ISO_WEEKDAYS])
      .notNull(),
    pickupPeriods: jsonb("pickup_periods")
      .$type<TimeSlot[]>()
      .default([...TIME_SLOTS])
      .notNull(),
    dropoffDays: jsonb("dropoff_days")
      .$type<IsoWeekday[]>()
      .default([...ISO_WEEKDAYS])
      .notNull(),
    dropoffPeriods: jsonb("dropoff_periods")
      .$type<TimeSlot[]>()
      .default([...TIME_SLOTS])
      .notNull(),
    // Optional exact hours at each end, « HH:MM » (0047). Given as a pair or not
    // at all; null means no exact hours stated. The periods above stay.
    // The built-in illustration the requester accepted for a request with no
    // photo (0047, A07); null means none. Always labelled « Illustration ».
    illustration: text("illustration").$type<"furniture" | "parcel" | "pallet" | "vehicle">(),
    pickupTimeFrom: text("pickup_time_from"),
    pickupTimeTo: text("pickup_time_to"),
    dropoffTimeFrom: text("dropoff_time_from"),
    dropoffTimeTo: text("dropoff_time_to"),

    // ---- Money ----
    // The shipper's expectation, not a cap. Carriers may bid above it.
    budgetCents: integer("budget_cents").notNull(),
    // Set on acceptance. No FK to offers: that would be circular, and the
    // invariant is held by the accept transaction (offers_engine_spec.md §5).
    acceptedOfferId: text("accepted_offer_id"),

    // ---- Expedion bridge (Phase B) ----
    origin: listingOriginEnum("origin").default("direct").notNull(),
    externalRef: text("external_ref"),

    // « Réf. 100042 » — the number people quote to each other for this job
    // (0033, listing_reference_spec.md). The sequence is its only writer: it
    // is on neither the create nor the update schema, and never reissued.
    reference: integer("reference")
      .default(sql`nextval('listing_reference_seq')`)
      .notNull()
      .unique(),

    // ---- Metadata ----
    offersCount: integer("offers_count").default(0).notNull(),
    views: integer("views").default(0).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    // Set when a transporter withdrew and the job went back on the board. Its
    // bidding window was machine-extended and its pickup window may have slid
    // forward, so it is not the job that was posted — and a carrier bidding on
    // it is entitled to know that (cancellations_spec.md §3.4).
    reopenedAt: timestamp("reopened_at"),
    // Set when the requester chose "Schedule for later" at /create. Only
    // meaningful while status is `scheduled`; `publishScheduled()` clears it
    // back to null the moment the cron flips the listing to `open` (or
    // expires it, if its own pickup window closed first).
    scheduledPublishAt: timestamp("scheduled_publish_at"),
    // When the request first went live — now, or when the scheduler published
    // it; null while it is a draft or scheduled. Not `created_at`: a draft
    // finished days later was dated, and sorted, by the day it was saved
    // (0036, draft_requests_spec.md §5).
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("listing_shipper_idx").on(table.shipperId),
    index("listing_category_idx").on(table.categoryId),
    index("listing_status_idx").on(table.status),
    index("listing_expires_idx").on(table.expiresAt),
    index("listing_origin_idx").on(table.origin),
    // Radius search over the pickup point.
    index("listing_pickup_geo_idx").on(table.pickupLat, table.pickupLng),
    // Functional GIN index for PostgreSQL Full-Text Search.
    index("listing_search_idx").using(
      "gin",
      sql`to_tsvector('french', ${table.title} || ' ' || ${table.description})`
    ),
  ]
);

// ========================================
// Photos Table
// ========================================
// Optional for a transport job - many are described in text alone.

export const photos = pgTable(
  "photos",
  {
    id: text("id").primaryKey(),
    listingId: text("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    order: integer("order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("photo_listing_idx").on(table.listingId)]
);

// ========================================
// Relations
// ========================================

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "categoryHierarchy",
  }),
  children: many(categories, {
    relationName: "categoryHierarchy",
  }),
  listings: many(listings),
}));

export const listingsRelations = relations(listings, ({ one, many }) => ({
  shipper: one(user, {
    fields: [listings.shipperId],
    references: [user.id],
  }),
  category: one(categories, {
    fields: [listings.categoryId],
    references: [categories.id],
  }),
  photos: many(photos),
}));

export const photosRelations = relations(photos, ({ one }) => ({
  listing: one(listings, {
    fields: [photos.listingId],
    references: [listings.id],
  }),
}));

// ========================================
// Type Exports
// ========================================

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export type Listing = typeof listings.$inferSelect;
export type InsertListing = typeof listings.$inferInsert;

export type Photo = typeof photos.$inferSelect;
export type InsertPhoto = typeof photos.$inferInsert;

export type ListingStatus = (typeof listingStatusEnum.enumValues)[number];
export type LocationType = (typeof locationTypeEnum.enumValues)[number];
export type ListingOrigin = (typeof listingOriginEnum.enumValues)[number];
