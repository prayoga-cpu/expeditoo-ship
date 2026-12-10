-- Timing per end (timing_per_end_spec.md): the delivery's own answer to
-- « vos dates sont-elles fixes ? » (R12), and several precise pickup dates on
-- one request (R14). Both nullable and additive: NULL reads as "the delivery
-- follows is_flexible" and "one pickup window", which is every existing row.
ALTER TABLE "listings" ADD COLUMN "dropoff_is_flexible" boolean;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "pickup_windows" jsonb;
