import { z } from "zod";
import { TRIP_VEHICLE_TYPES } from "@/lib/trip-vehicle";

// ========================================
// Free carrier search DTO
// ========================================
// A signed-in person asks « who drives from A to B, on this day? » without a
// request posted (V21, docs/specs/carrier_search_spec.md). The answer is the
// same nine-field `carrierMatchSchema` the job's own tab uses: this surface
// adds a way to ask, never a field to learn.

const place = z.string().trim().min(2, "Town required").max(120);
const country = z
  .string()
  .trim()
  .length(2)
  .transform((value) => value.toUpperCase());

export const carrierSearchSchema = z.object({
  from: place,
  to: place,
  /** `YYYY-MM-DD`. Empty means « the next thirty days ». */
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /** V15: only trips driven in this type of vehicle. */
  vehicleType: z.enum(TRIP_VEHICLE_TYPES).optional(),
  /** V15: only vehicles with a tail lift. A query string sends « 1 ». */
  tailLift: z
    .preprocess((value) => (value === "1" || value === "true" || value === true ? true : undefined), z.boolean().optional()),
  fromCountry: country.optional(),
  toCountry: country.optional(),
});

export const carrierSearchContactSchema = carrierSearchSchema.extend({
  /** `carrier_routes.id`, opaque; the search is re-run to authorise it. */
  matchId: z.string().min(1),
});

export type CarrierSearchInput = z.infer<typeof carrierSearchSchema>;
export type CarrierSearchContactInput = z.infer<typeof carrierSearchContactSchema>;
