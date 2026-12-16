import { z } from "zod";
import { WALLET_METHODS } from "@/db/schema/wallet";

export const startTopupSchema = z.object({
  amountCents: z.number().int().positive(),
  method: z.enum(WALLET_METHODS),
});
export type StartTopupInput = z.infer<typeof startTopupSchema>;

export const settleTransferSchema = z.object({
  received: z.boolean(),
});
