-- T15 of the December review sheet (STATUS.md portal §1a): a trip's free space
-- as a size, not only a weight — « indiquer les tailles plus que le poids ».
-- The ids are the `/create` presets (SIZE_PRESET_IDS,
-- src/features/app/create/cargo.ts), so a trip and a job speak one vocabulary.
--
-- Additive and nullable: a trip with no size declared excludes nothing, like a
-- trip with no weight (carrier_trip_capacity_size_spec.md). Nothing to backfill.

ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "capacity_size" text;--> statement-breakpoint
ALTER TABLE "carrier_routes" DROP CONSTRAINT IF EXISTS "carrier_routes_capacity_size_check";--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD CONSTRAINT "carrier_routes_capacity_size_check" CHECK ("capacity_size" IS NULL OR "capacity_size" IN ('xs', 's', 'm', 'l', 'xl', 'xxl'));
