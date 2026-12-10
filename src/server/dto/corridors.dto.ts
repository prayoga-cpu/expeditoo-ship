import { z } from "zod";
import { recentRequestSchema } from "./recent-requests.dto";

// ========================================
// Corridor pages DTO
// ========================================
// What the public route pages may say (docs/specs/corridor_pages_spec.md §4).
// Anyone reads it, signed in or not, and the CDN keeps it for an hour — so it
// is parsed on the way out and `z.object` drops every key it does not name.
// No id, reference, requester, carrier, street, postal code or coordinate; a
// field added here is a spec change.

const town = z.object({ name: z.string(), country: z.string() });

/** One corridor, as the hub and the sitemap list it. */
export const corridorSummarySchema = z.object({
  slug: z.string(),
  from: town,
  to: town,
  requests: z.number().int(),
  openNow: z.number().int(),
});

/**
 * An open request on the page: what a card may carry, minus the two fields
 * that address a private page — the teaser links nowhere.
 */
export const corridorRequestSchema = recentRequestSchema.omit({
  id: true,
  reference: true,
  // The home page's map points (A2): a corridor page draws no map, and its
  // promise is « no pin anywhere », rounded or not.
  pickupPoint: true,
  dropoffPoint: true,
});

export const corridorDetailSchema = corridorSummarySchema.extend({
  /** Present only from 5 requests (spec §4). Cents. */
  budget: z.object({ median: z.number().int(), min: z.number().int(), max: z.number().int() }).nullable(),
  /** A count of carriers who declared a trajet covering it; null when unknown. */
  carriers: z.number().int().nullable(),
  /** Up to three, newest first. */
  latest: z.array(corridorRequestSchema).max(3),
  /** The opposite direction, when it qualifies too. */
  reverse: corridorSummarySchema.nullable(),
});

export type CorridorSummary = z.output<typeof corridorSummarySchema>;
export type CorridorDetail = z.output<typeof corridorDetailSchema>;
