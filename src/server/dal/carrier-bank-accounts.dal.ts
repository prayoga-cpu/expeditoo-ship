import { db } from "@/db";
import { carrierBankAccounts } from "@/db/schema/carrier-bank-accounts";
import { eq } from "drizzle-orm";

export const carrierBankAccountsDal = {
  async upsert(data: typeof carrierBankAccounts.$inferInsert) {
    await db
      .insert(carrierBankAccounts)
      .values(data)
      .onConflictDoUpdate({
        target: carrierBankAccounts.carrierId,
        set: {
          holderName: data.holderName,
          ibanEnc: data.ibanEnc,
          bicEnc: data.bicEnc,
        },
      });
  },

  async get(carrierId: string) {
    const [row] = await db
      .select()
      .from(carrierBankAccounts)
      .where(eq(carrierBankAccounts.carrierId, carrierId));
    return row;
  },
};
