-- W2 and W1 of the feedback portal (STATUS.md), decided on 2026-12-10.
--
-- `saved_messages`: a person's own reusable messages for a conversation
-- (docs/specs/saved_messages_spec.md). Soft-deleted so a starter message,
-- written once per account, never comes back after its owner removed it.
--
-- `feedback_tickets.rating`: an optional 1–5 rating of the app on a
-- « general » ticket (docs/specs/app_rating_spec.md). Private to the team.
--
-- Additive only: a new table and a nullable column. Nothing to backfill.

CREATE TABLE IF NOT EXISTS "saved_messages" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "body" text NOT NULL,
  "starter_key" text,
  "deleted_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saved_messages_user_idx" ON "saved_messages" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "saved_messages_user_starter_uq" ON "saved_messages" ("user_id", "starter_key");--> statement-breakpoint
ALTER TABLE "feedback_tickets" ADD COLUMN IF NOT EXISTS "rating" smallint;--> statement-breakpoint
ALTER TABLE "feedback_tickets" DROP CONSTRAINT IF EXISTS "feedback_tickets_rating_check";--> statement-breakpoint
ALTER TABLE "feedback_tickets" ADD CONSTRAINT "feedback_tickets_rating_check" CHECK ("rating" IS NULL OR ("rating" BETWEEN 1 AND 5));
