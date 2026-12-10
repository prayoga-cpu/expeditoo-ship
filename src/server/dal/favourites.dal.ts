import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { favourites, type FavouriteKind } from "@/db/schema/favourites";
import { shipments } from "@/db/schema/shipments";
import { listings } from "@/db/schema/listings";
import { carriers } from "@/db/schema/carriers";
import { user } from "@/db/schema/users";

/**
 * Which side of a run each kind sits on: a requester keeps a carrier (they
 * were the shipper, the other the carrier), a carrier keeps a requester.
 */
function pairOf(ownerId: string, otherId: string, kind: FavouriteKind) {
  return kind === "carrier"
    ? and(eq(shipments.shipperId, ownerId), eq(shipments.carrierId, otherId))
    : and(eq(shipments.carrierId, ownerId), eq(shipments.shipperId, otherId));
}

export const favouritesDal = {
  /** Runs the two shared that were not cancelled: what makes keeping possible. */
  async sharedRuns(ownerId: string, otherId: string, kind: FavouriteKind) {
    const [row] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(shipments)
      .where(and(pairOf(ownerId, otherId, kind), ne(shipments.status, "CANCELLED")));
    return row?.total ?? 0;
  },

  async find(ownerId: string, otherId: string, kind: FavouriteKind) {
    const [row] = await db
      .select()
      .from(favourites)
      .where(
        and(
          eq(favourites.userId, ownerId),
          eq(favourites.favouriteUserId, otherId),
          eq(favourites.kind, kind)
        )
      );
    return row;
  },

  /** Idempotent: a second add of the same person returns the first row. */
  async add(ownerId: string, otherId: string, kind: FavouriteKind) {
    await db
      .insert(favourites)
      .values({ id: nanoid(), userId: ownerId, favouriteUserId: otherId, kind })
      .onConflictDoNothing();
    return this.find(ownerId, otherId, kind);
  },

  /** Removes the owner's own row only; false when there was none of theirs. */
  async remove(ownerId: string, id: string) {
    const removed = await db
      .delete(favourites)
      .where(and(eq(favourites.id, id), eq(favourites.userId, ownerId)))
      .returning({ id: favourites.id });
    return removed.length > 0;
  },

  /** The owner's list of one kind, newest first, with what a row shows. */
  async list(ownerId: string, kind: FavouriteKind) {
    return db
      .select({
        id: favourites.id,
        kind: favourites.kind,
        createdAt: favourites.createdAt,
        personId: user.id,
        name: user.name,
        image: user.image,
        userRating: user.rating,
        carrierRating: carriers.averageRating,
        carrierRatings: carriers.totalRatings,
      })
      .from(favourites)
      .innerJoin(user, eq(user.id, favourites.favouriteUserId))
      .leftJoin(carriers, eq(carriers.userId, user.id))
      .where(and(eq(favourites.userId, ownerId), eq(favourites.kind, kind)))
      .orderBy(desc(favourites.createdAt));
  },

  /**
   * The towns of the runs done together, per person: only what both already
   * know, because both were on those runs. Delivered runs, newest first.
   */
  async routesTogether(ownerId: string, otherIds: string[], kind: FavouriteKind) {
    if (otherIds.length === 0) return [];
    const other = kind === "carrier" ? shipments.carrierId : shipments.shipperId;
    const mine = kind === "carrier" ? shipments.shipperId : shipments.carrierId;
    return db
      .select({
        personId: other,
        from: listings.pickupCity,
        to: listings.dropoffCity,
        deliveredAt: shipments.updatedAt,
      })
      .from(shipments)
      .innerJoin(listings, eq(listings.id, shipments.listingId))
      .where(and(eq(mine, ownerId), inArray(other, otherIds), eq(shipments.status, "DELIVERED")))
      .orderBy(desc(shipments.updatedAt));
  },
};
