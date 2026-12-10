import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { savedMessages, type InsertSavedMessage } from "@/db/schema/saved-messages";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Permission-blind: every caller passes the owner it already resolved. */
export const savedMessagesDal = {
  /** The owner's live messages, oldest first. */
  async listLive(userId: string, tx: Executor = db) {
    return tx
      .select()
      .from(savedMessages)
      .where(and(eq(savedMessages.userId, userId), isNull(savedMessages.deletedAt)))
      .orderBy(asc(savedMessages.createdAt), asc(savedMessages.id));
  },

  /** Every starter this account ever received, deleted ones included. */
  async starterKeys(userId: string, tx: Executor = db): Promise<string[]> {
    const rows = await tx
      .select({ key: savedMessages.starterKey })
      .from(savedMessages)
      .where(and(eq(savedMessages.userId, userId), sql`${savedMessages.starterKey} is not null`));
    return rows.map((r) => r.key).filter((k): k is string => k !== null);
  },

  async countLive(userId: string, tx: Executor = db): Promise<number> {
    const [row] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(savedMessages)
      .where(and(eq(savedMessages.userId, userId), isNull(savedMessages.deletedAt)));
    return row?.n ?? 0;
  },

  async create(row: InsertSavedMessage, tx: Executor = db) {
    const [created] = await tx.insert(savedMessages).values(row).returning();
    return created;
  },

  /** Two tabs reading at once must not seed a starter twice. */
  async createStarters(rows: InsertSavedMessage[], tx: Executor = db) {
    if (rows.length === 0) return;
    await tx.insert(savedMessages).values(rows).onConflictDoNothing();
  },

  /** Scoped to the owner in the WHERE, so a foreign id touches nothing. */
  async updateBody(id: string, userId: string, body: string, tx: Executor = db) {
    const [row] = await tx
      .update(savedMessages)
      .set({ body })
      .where(
        and(
          eq(savedMessages.id, id),
          eq(savedMessages.userId, userId),
          isNull(savedMessages.deletedAt)
        )
      )
      .returning();
    return row;
  },

  async softDelete(id: string, userId: string, tx: Executor = db) {
    const [row] = await tx
      .update(savedMessages)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(savedMessages.id, id),
          eq(savedMessages.userId, userId),
          isNull(savedMessages.deletedAt)
        )
      )
      .returning({ id: savedMessages.id });
    return row;
  },
};
