import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema/users";
import {
  walletTransactions,
  type InsertWalletTransaction,
  type WalletTransaction,
} from "@/db/schema/wallet";

export type Executor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export const walletDal = {
  /**
   * Serialises every balance-changing write of one account for the length of
   * the transaction. Two accepts paid from the wallet at once would otherwise
   * both read the same balance and both spend it.
   */
  async lock(userId: string, tx: Executor) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"wallet:" + userId}))`);
  },

  /** The sum of the settled rows. */
  async balance(userId: string, tx: Executor = db): Promise<number> {
    const [row] = await tx
      .select({ total: sql<string>`coalesce(sum(${walletTransactions.amountCents}), 0)` })
      .from(walletTransactions)
      .where(
        and(eq(walletTransactions.userId, userId), eq(walletTransactions.status, "completed"))
      );
    return Number(row?.total ?? 0);
  },

  async insert(values: InsertWalletTransaction, tx: Executor = db) {
    const [row] = await tx.insert(walletTransactions).values(values).returning();
    return row;
  },

  async getById(id: string, tx: Executor = db) {
    const [row] = await tx
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.id, id))
      .limit(1);
    return row as WalletTransaction | undefined;
  },

  async listForUser(userId: string, limit = 50) {
    return await db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.userId, userId))
      .orderBy(desc(walletTransactions.createdAt))
      .limit(limit);
  },

  async countPendingTransfers(userId: string) {
    const [row] = await db
      .select({ count: sql<string>`count(*)` })
      .from(walletTransactions)
      .where(
        and(
          eq(walletTransactions.userId, userId),
          eq(walletTransactions.status, "pending"),
          eq(walletTransactions.method, "bank_transfer")
        )
      );
    return Number(row?.count ?? 0);
  },

  async attachSession(id: string, sessionId: string) {
    await db
      .update(walletTransactions)
      .set({ stripeCheckoutSessionId: sessionId })
      .where(eq(walletTransactions.id, id));
  },

  /**
   * Compare-and-set out of `pending`: a webhook, the return page and a retry
   * may all try to settle one top-up, and only one of them may credit it.
   */
  async settle(
    id: string,
    to: "completed" | "cancelled",
    patch: { settledBy?: string | null; stripePaymentIntentId?: string | null; note?: string | null },
    tx: Executor = db
  ) {
    const [row] = await tx
      .update(walletTransactions)
      .set({ status: to, settledAt: new Date(), ...patch })
      .where(and(eq(walletTransactions.id, id), eq(walletTransactions.status, "pending")))
      .returning();
    return row as WalletTransaction | undefined;
  },

  async findByPayment(paymentId: string, kind: "payment" | "refund", tx: Executor = db) {
    const [row] = await tx
      .select()
      .from(walletTransactions)
      .where(and(eq(walletTransactions.paymentId, paymentId), eq(walletTransactions.kind, kind)))
      .limit(1);
    return row as WalletTransaction | undefined;
  },

  /** The bank transfers finance has yet to see arrive, oldest first. */
  async pendingTransfers() {
    return await db
      .select({
        id: walletTransactions.id,
        reference: walletTransactions.reference,
        amountCents: walletTransactions.amountCents,
        createdAt: walletTransactions.createdAt,
        userName: user.name,
        userEmail: user.email,
      })
      .from(walletTransactions)
      .innerJoin(user, eq(user.id, walletTransactions.userId))
      .where(
        and(eq(walletTransactions.status, "pending"), eq(walletTransactions.method, "bank_transfer"))
      )
      .orderBy(walletTransactions.createdAt);
  },
};
