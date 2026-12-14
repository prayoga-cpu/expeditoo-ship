import { carrierBankAccountsDal } from "@/server/dal/carrier-bank-accounts.dal";
import { carriersDal } from "@/server/dal/carriers.dal";
import { decryptField, encryptField, isFieldCryptoConfigured } from "@/lib/field-crypto";
import { carrierFileHistory } from "@/server/services/carrier-file-history.service";
import { userHasRole } from "@/server/dal/users.dal";

export class CarrierBankError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
    this.name = "CarrierBankError";
  }
}

const err = (code: string, status: number) => new CarrierBankError(code, status);

const compact = (value: string) => value.replace(/\s+/g, "").toUpperCase();

/** What an admin or finance account reads: the account, in full. */
export interface RevealedBankAccount {
  holderName: string;
  accountNumber: string;
  bic: string;
}

export const carrierBankService = {
  /**
   * Keeps the account in full when a key is configured. With no key the
   * caller keeps doing what it did before (last 4 only) and `false` says so:
   * the screen is told rather than left to believe more was stored.
   */
  async save(
    carrierId: string,
    input: { holderName: string; iban: string; bic: string }
  ): Promise<boolean> {
    if (!isFieldCryptoConfigured()) {
      console.warn("BANK_DATA_KEY is not set: only the last 4 of the IBAN are kept");
      return false;
    }
    await carrierBankAccountsDal.upsert({
      carrierId,
      holderName: input.holderName.trim(),
      ibanEnc: encryptField(compact(input.iban)),
      bicEnc: encryptField(compact(input.bic)),
    });
    return true;
  },

  /** The holder's name only: what the payout queue shows beside the last 4. */
  async holderOf(carrierId: string): Promise<string | null> {
    return (await carrierBankAccountsDal.get(carrierId))?.holderName ?? null;
  },

  /**
   * The account in full, for the person about to make the transfer. Admin and
   * finance only (not operator, not support), and every read is an event on
   * the driver's file with who read it.
   */
  async reveal(actorUserId: string, carrierId: string): Promise<RevealedBankAccount> {
    const [isAdmin, isFinance] = await Promise.all([
      userHasRole(actorUserId, "admin"),
      userHasRole(actorUserId, "finance"),
    ]);
    if (!isAdmin && !isFinance) throw err("FORBIDDEN", 403);

    const carrier = await carriersDal.getById(carrierId);
    if (!carrier) throw err("CARRIER_NOT_FOUND", 404);
    const row = await carrierBankAccountsDal.get(carrierId);
    if (!row) throw err("BANK_ACCOUNT_NOT_ON_FILE", 404);

    await carrierFileHistory.record(carrierId, "bank_viewed", { actorId: actorUserId });
    return {
      holderName: row.holderName,
      accountNumber: decryptField(row.ibanEnc),
      bic: decryptField(row.bicEnc),
    };
  },
};
