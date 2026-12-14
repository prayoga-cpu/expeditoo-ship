import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { carriers } from "./carriers";

/**
 * The account a driver is paid into, kept in full (V5, 13 Dec 2026;
 * bank_details_spec.md). Its own table, as `user_contact_details` is: no
 * `carriers: true` join, no relation declared, so nothing that loads a driver
 * can carry it. The IBAN and BIC are AES-GCM ciphertext (`field-crypto.ts`);
 * only `holder_name` is plain. Read in full by admin and finance accounts
 * through one route that writes an event each time.
 */
export const carrierBankAccounts = pgTable("carrier_bank_accounts", {
  carrierId: text("carrier_id")
    .primaryKey()
    .references(() => carriers.id, { onDelete: "cascade" }),
  holderName: text("holder_name").notNull(),
  ibanEnc: text("iban_enc").notNull(),
  bicEnc: text("bic_enc").notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export type CarrierBankAccount = typeof carrierBankAccounts.$inferSelect;
