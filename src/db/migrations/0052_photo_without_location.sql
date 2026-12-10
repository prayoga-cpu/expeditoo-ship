-- A pickup or delivery photo may be recorded without a location fix
-- (photo_without_location_spec.md, decision of 2026-12-10 on U17).
--
-- A phone that refuses or cannot give a position left its driver unable to
-- take the photo the status move requires, so a delivered job could not be
-- marked delivered. The photo stays mandatory; the fix does not. Loosening
-- only: every existing row keeps its coordinates.

ALTER TABLE "shipment_photos" ALTER COLUMN "captured_lat" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "shipment_photos" ALTER COLUMN "captured_lng" DROP NOT NULL;
