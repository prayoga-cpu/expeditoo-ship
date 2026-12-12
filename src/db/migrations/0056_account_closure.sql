-- A deleted account keeps its row (account_deletion_spec.md §2).
--
-- Deleting a user used to remove the row, and every foreign key into it
-- cascades: the other party's shipments, payments, invoices and messages went
-- with it. An account is now closed in place: the row stays, stripped of what
-- identifies the person, and this column says when.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp;
