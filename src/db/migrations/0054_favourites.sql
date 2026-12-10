-- Favourites (U3, T9; docs/specs/favourites_spec.md): a requester keeps the
-- carriers they have worked with, a carrier the requesters they have worked
-- for. One row per (owner, person, kind). Additive: one new table.

CREATE TABLE IF NOT EXISTS "favourites" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "favourite_user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "favourites_kind_check" CHECK ("kind" IN ('carrier', 'requester'))
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "favourites_user_idx" ON "favourites" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "favourites_owner_person_kind_uq" ON "favourites" ("user_id", "favourite_user_id", "kind");
