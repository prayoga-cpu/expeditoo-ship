-- A second phone for the account itself (V7, 13 Dec, phones_spec.md §2).
-- Additive: one nullable column on the table only its owner and staff read.

ALTER TABLE "user_contact_details" ADD COLUMN IF NOT EXISTS "phone_2" text;
