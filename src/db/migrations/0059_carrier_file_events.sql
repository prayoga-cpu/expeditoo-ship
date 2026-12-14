-- The history of a driver's file (C18, approved 13 Dec; carrier_file_history_spec.md).
-- Additive: one new table. Nothing is back-filled: the past was not recorded.

CREATE TABLE IF NOT EXISTS "carrier_file_events" (
  "id" text PRIMARY KEY NOT NULL,
  "carrier_id" text NOT NULL REFERENCES "carriers"("id") ON DELETE CASCADE,
  "type" text NOT NULL,
  "actor_id" text REFERENCES "user"("id") ON DELETE SET NULL,
  "reason" text,
  "changes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "carrier_file_events_carrier_idx"
  ON "carrier_file_events" ("carrier_id", "created_at");
