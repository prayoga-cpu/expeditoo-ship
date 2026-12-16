-- V9 of the 13 December messages, decided by the owner on 2026-12-16: a
-- requester keeps a balance, tops it up by card or by bank transfer, and may
-- pay a request from it (wallet_spec.md).
--
-- Additive. `wallet_transactions` is a ledger: a row is never updated except
-- to settle a pending top-up, and the balance is the sum of the settled rows.

ALTER TYPE "payment_source" ADD VALUE IF NOT EXISTS 'wallet';--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "wallet_transactions" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "kind" text NOT NULL,
  "method" text,
  "amount_cents" integer NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "reference" text NOT NULL,
  "stripe_checkout_session_id" text,
  "stripe_payment_intent_id" text,
  "payment_id" text REFERENCES "payments"("id") ON DELETE RESTRICT,
  "note" text,
  "settled_by" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "settled_at" timestamp,
  CONSTRAINT "wallet_transactions_kind_check" CHECK ("kind" IN ('topup', 'payment', 'refund')),
  CONSTRAINT "wallet_transactions_method_check" CHECK ("method" IS NULL OR "method" IN ('card', 'bank_transfer')),
  CONSTRAINT "wallet_transactions_status_check" CHECK ("status" IN ('pending', 'completed', 'cancelled')),
  CONSTRAINT "wallet_transactions_sign_check" CHECK (("kind" = 'payment' AND "amount_cents" < 0) OR ("kind" <> 'payment' AND "amount_cents" > 0))
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wallet_transactions_reference_idx" ON "wallet_transactions" ("reference");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wallet_transactions_session_idx" ON "wallet_transactions" ("stripe_checkout_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wallet_transactions_payment_kind_idx" ON "wallet_transactions" ("payment_id", "kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "wallet_transactions_user_idx" ON "wallet_transactions" ("user_id", "created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "wallet_transactions_pending_idx" ON "wallet_transactions" ("status", "method");
