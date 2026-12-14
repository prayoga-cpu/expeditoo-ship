-- A driver's bank account in full, encrypted (V5, 13 Dec; bank_details_spec.md).
-- Additive: one new table. carriers.iban_last4 / bic_last4 stay as they are.

CREATE TABLE IF NOT EXISTS "carrier_bank_accounts" (
  "carrier_id" text PRIMARY KEY NOT NULL REFERENCES "carriers"("id") ON DELETE CASCADE,
  "holder_name" text NOT NULL,
  "iban_enc" text NOT NULL,
  "bic_enc" text NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
