import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { account } from "@/db/schema";

/**
 * Remove a user's email-and-password sign-in (Better Auth's `credential`
 * account), leaving every other way in. Answers how many rows went.
 */
export async function deleteCredentialAccounts(userId: string): Promise<number> {
  const deleted = await db
    .delete(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
    .returning({ id: account.id });

  return deleted.length;
}

/**
 * Does this person sign in with an e-mail and password? A Google-only account
 * has no credential row, and its address is Google's to change, not ours
 * (change_email_spec.md §3).
 */
export async function hasCredentialAccount(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
    .limit(1);
  return Boolean(row);
}
