-- A trajet may name stops between its two ends (client_answers_2026_12_13_spec.md §3).
-- Additive: every existing trajet keeps an empty list and matches as before.
ALTER TABLE "carrier_routes" ADD COLUMN "waypoints" jsonb DEFAULT '[]'::jsonb NOT NULL;
