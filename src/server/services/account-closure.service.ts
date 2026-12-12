import { db } from "@/db";
import { accountClosureDal } from "@/server/dal/account-closure.dal";
import { offersDal } from "@/server/dal/offers.dal";
import * as usersDal from "@/server/dal/users.dal";
import { holdsAdmin, isSystemAccount } from "@/server/services/account-policy";
import { emailService } from "@/server/services/email.service";
import { listingsService } from "@/server/services/listings.service";

// ========================================
// Deleting an account — account_deletion_spec.md
// ========================================

/**
 * An account is deleted by its owner or by an admin, and both go through
 * here. The row is **kept**: every foreign key into `user` cascades, so
 * removing it took the other party's runs, payments, invoices and messages
 * with it. What goes is what identifies the person and every way to sign in;
 * what is left is named « Compte supprimé » wherever it is still shown.
 */

export class AccountClosureError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    public readonly details?: Record<string, unknown>
  ) {
    super(code);
    this.name = "AccountClosureError";
  }
}

const err = (code: string, status: number, details?: Record<string, unknown>) =>
  new AccountClosureError(code, status, details);

export type ClosedBy = "self" | "admin";

/** Who cannot be deleted, by anybody. */
async function assertDeletable(userId: string) {
  const target = await usersDal.getUserById(userId);
  if (!target) throw err("USER_NOT_FOUND", 404);
  if (target.deletedAt) throw err("ACCOUNT_ALREADY_DELETED", 409);
  if (holdsAdmin(target.roles)) throw err("CANNOT_DELETE_ADMIN", 403);
  if (isSystemAccount(userId)) throw err("CANNOT_DELETE_SYSTEM_USER", 403);
  return target;
}

/** Requests nobody has taken end here, and their bidders are told. */
async function cancelUnawardedRequests(userId: string) {
  for (const listingId of await accountClosureDal.unawardedListingIds(userId)) {
    await listingsService.cancelListing(userId, listingId);
  }
}

async function close(userId: string, by: ClosedBy) {
  const target = await assertDeletable(userId);

  // A run somebody is waiting on cannot lose one of its parties. The answer
  // names the runs, so the screen can lead to them (no_dead_ends_spec.md).
  const live = await accountClosureDal.liveRunIds(userId);
  if (live.length > 0) throw err("ACCOUNT_HAS_LIVE_RUNS", 409, { shipmentIds: live });

  await cancelUnawardedRequests(userId);

  await db.transaction(async (tx) => {
    // Asked again under the same transaction as the write: an award landing
    // between the check above and here must stop the deletion.
    const still = await accountClosureDal.liveRunIds(userId, tx);
    if (still.length > 0) throw err("ACCOUNT_HAS_LIVE_RUNS", 409, { shipmentIds: still });

    await offersDal.withdrawAllPendingForCarrier(userId, tx);
    await accountClosureDal.strip(userId, target.email, tx);
  });

  // The confirmation goes to the address the account had; it is the last
  // mail this person gets. Contained: the deletion is done either way.
  let emailed = false;
  try {
    emailed = await emailService.sendAccountDeletedEmail(target.email, {
      recipientName: target.name,
      by,
    });
  } catch (error) {
    console.error("Account deletion mail failed", userId, error);
  }

  return { id: userId, email: target.email, emailed };
}

export const accountClosureService = {
  /**
   * The owner deletes their own account. `confirmEmail` is what they typed in
   * the dialog; it must be the account's address. A borrowed session never
   * deletes the account it is looking at.
   */
  async closeOwn(
    session: { userId: string; email: string; borrowed: boolean },
    confirmEmail: string
  ) {
    if (session.borrowed) throw err("FORBIDDEN", 403);
    if (confirmEmail.trim().toLowerCase() !== session.email.toLowerCase()) {
      throw err("CONFIRMATION_MISMATCH", 400);
    }
    return close(session.userId, "self");
  },

  /** An admin deletes somebody else's account. */
  async closeByAdmin(adminId: string, userId: string) {
    const actor = await usersDal.getUserById(adminId);
    if (!actor || !holdsAdmin(actor.roles)) throw err("NOT_ADMIN", 403);
    if (adminId === userId) throw err("SELF_DELETE_NOT_ALLOWED", 400);
    return close(userId, "admin");
  },
};
