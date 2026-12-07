-- T12 of the December review sheet (STATUS.md portal §1a): how the carrier
-- answered the requester's last counter-price — `accepted` (the client's price
-- became the offer's price), `declined` (the carrier kept theirs) or `revised`
-- (the carrier answered with a new price). `respondToCounter` writes it and a
-- new counter-price clears it, so it always describes the latest exchange.
-- Without it the carrier's own card could only say « Vous avez proposé X »,
-- even when X was the client's price they had just accepted.
--
-- Additive and nullable: an offer nobody countered, and every offer answered
-- before this column, reads "no answer recorded". Nothing to backfill.

ALTER TABLE "offers" ADD COLUMN IF NOT EXISTS "counter_answer" text;--> statement-breakpoint
ALTER TABLE "offers" DROP CONSTRAINT IF EXISTS "offers_counter_answer_check";--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_counter_answer_check" CHECK ("counter_answer" IS NULL OR "counter_answer" IN ('accepted', 'declined', 'revised'));
