-- A second phone for the person to contact (C14, phones_spec.md §2).
-- Additive: one nullable column on the table only its owner and staff read.

ALTER TABLE "user_contact_details" ADD COLUMN IF NOT EXISTS "relative_phone_2" text;
