-- V15 and V19 of the 13 December messages (docs/specs/client_feedback_2026_12_13_spec.md):
-- what a trip is driven in, whether it has a tail lift, how many drivers run it
-- and the largest load it takes.
--
-- Additive and optional: a trip that says nothing excludes nothing and shows
-- nothing. `vehicle_type` is text with a CHECK like `capacity_size` (0050), so a
-- later type is a one-line change rather than an enum migration.
-- `tail_lift` and `driver_count` have defaults, so every existing row is valid.

ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "vehicle_type" text;--> statement-breakpoint
ALTER TABLE "carrier_routes" DROP CONSTRAINT IF EXISTS "carrier_routes_vehicle_type_check";--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD CONSTRAINT "carrier_routes_vehicle_type_check" CHECK ("vehicle_type" IS NULL OR "vehicle_type" IN ('little_car', 'berline', 'break', 'small_van', 'van', 'truck'));--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "tail_lift" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "driver_count" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "carrier_routes" DROP CONSTRAINT IF EXISTS "carrier_routes_driver_count_check";--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD CONSTRAINT "carrier_routes_driver_count_check" CHECK ("driver_count" BETWEEN 1 AND 10);--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "max_volume_m3" numeric(6, 2);--> statement-breakpoint
ALTER TABLE "carrier_routes" DROP CONSTRAINT IF EXISTS "carrier_routes_max_volume_check";--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD CONSTRAINT "carrier_routes_max_volume_check" CHECK ("max_volume_m3" IS NULL OR ("max_volume_m3" > 0 AND "max_volume_m3" <= 120));
