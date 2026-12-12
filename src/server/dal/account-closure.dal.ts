import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema/users";
import { addresses } from "@/db/schema/addresses";
import { carriers } from "@/db/schema/carriers";
import { carrierRoutes } from "@/db/schema/carrier-routes";
import { favourites } from "@/db/schema/favourites";
import { listings } from "@/db/schema/listings";
import { notifications } from "@/db/schema/notifications";
import { savedMessages } from "@/db/schema/saved-messages";
import { shipments } from "@/db/schema/shipments";
import { userContactDetails } from "@/db/schema/user-contact-details";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A run somebody is still waiting on. */
const LIVE = ["PENDING", "ASSIGNED", "PICKED_UP", "IN_TRANSIT"] as const;

/** What an account that no longer exists is called, everywhere it is named. */
export const DELETED_ACCOUNT_NAME = "Compte supprimé";

/** The address a closed account is parked on: unique, and reaches nobody. */
export const deletedEmailFor = (userId: string) => `deleted-${userId}@deleted.expeditop.invalid`;

/** Reads and the one write of account_deletion_spec.md. Permission-blind. */
export const accountClosureDal = {
  async get(userId: string, tx: Executor = db) {
    const [row] = await tx
      .select({ id: user.id, email: user.email, name: user.name, deletedAt: user.deletedAt })
      .from(user)
      .where(eq(user.id, userId));
    return row;
  },

  /** Runs this account is a party to, in any seat, that are not over. */
  async liveRunIds(userId: string, tx: Executor = db): Promise<string[]> {
    const rows = await tx
      .select({ id: shipments.id })
      .from(shipments)
      .where(
        and(
          or(
            eq(shipments.shipperId, userId),
            eq(shipments.carrierId, userId),
            eq(shipments.driverId, userId)
          ),
          inArray(shipments.status, [...LIVE])
        )
      );
    return rows.map((r) => r.id);
  },

  /** Requests of theirs nobody has taken: drafts, scheduled, and on the board. */
  async unawardedListingIds(userId: string, tx: Executor = db): Promise<string[]> {
    const rows = await tx
      .select({ id: listings.id })
      .from(listings)
      .where(
        and(
          eq(listings.shipperId, userId),
          inArray(listings.status, ["draft", "scheduled", "open"])
        )
      );
    return rows.map((r) => r.id);
  },

  /**
   * Strips the account of what identifies the person and of every way in.
   * The `user` row stays, and with it everything the other party relies on:
   * runs, payments, invoices, reviews, messages. Call inside a transaction.
   */
  async strip(userId: string, email: string, tx: Executor) {
    await tx.delete(session).where(eq(session.userId, userId));
    await tx.delete(account).where(eq(account.userId, userId));
    await tx.delete(verification).where(eq(verification.identifier, email));
    await tx.delete(userContactDetails).where(eq(userContactDetails.userId, userId));
    await tx.delete(addresses).where(eq(addresses.userId, userId));
    await tx.delete(savedMessages).where(eq(savedMessages.userId, userId));
    await tx.delete(notifications).where(eq(notifications.userId, userId));
    await tx
      .delete(favourites)
      .where(or(eq(favourites.userId, userId), eq(favourites.favouriteUserId, userId)));

    // The driver file stays for the runs that name it; it stops being offered.
    const [carrier] = await tx
      .update(carriers)
      .set({
        status: "deregistered",
        deregisteredAt: new Date(),
        deregistrationReason: "Compte supprimé",
        absentSince: null,
        absentUntil: null,
        absenceReason: null,
      })
      .where(eq(carriers.userId, userId))
      .returning({ id: carriers.id });
    if (carrier) {
      await tx
        .update(carrierRoutes)
        .set({ isDiscoverable: false })
        .where(eq(carrierRoutes.carrierId, carrier.id));
    }

    await tx
      .update(user)
      .set({
        name: DELETED_ACCOUNT_NAME,
        firstName: null,
        lastName: null,
        alias: null,
        image: null,
        email: deletedEmailFor(userId),
        emailVerified: false,
        banned: true,
        deletedAt: new Date(),
      })
      .where(eq(user.id, userId));
  },
};
