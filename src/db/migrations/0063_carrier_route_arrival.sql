-- V13 of the 13 December messages, decided on 2026-12-16: a trip may say when
-- it arrives, as a number of days after it leaves (0 = the same day).
--
-- Additive and optional: NULL says nothing, which is what every existing trip
-- says. An offset and not a date, because a recurring trip has no date of its
-- own. Nothing matches on it: the corridor still matches on the departure day.

ALTER TABLE "carrier_routes" ADD COLUMN IF NOT EXISTS "arrival_offset_days" smallint;--> statement-breakpoint
ALTER TABLE "carrier_routes" DROP CONSTRAINT IF EXISTS "carrier_routes_arrival_offset_check";--> statement-breakpoint
ALTER TABLE "carrier_routes" ADD CONSTRAINT "carrier_routes_arrival_offset_check" CHECK ("arrival_offset_days" IS NULL OR "arrival_offset_days" BETWEEN 0 AND 14);
