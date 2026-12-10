import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema/shipments";
import { listings } from "@/db/schema/listings";
import { payments } from "@/db/schema/payments";
import { carriers } from "@/db/schema/carriers";
import { user } from "@/db/schema/users";
import { userContactDetails } from "@/db/schema/user-contact-details";

/**
 * What decides whether two parties of a run may read each other's phone, and
 * the two phones themselves (phones_spec.md §3). Permission-blind, like every
 * DAL: the service decides who reads which.
 */
export const shipmentContactDal = {
  /** The run, its job's inlet, and whether its payment has been taken. */
  async context(shipmentId: string) {
    const [row] = await db
      .select({
        shipperId: shipments.shipperId,
        carrierId: shipments.carrierId,
        driverId: shipments.driverId,
        status: shipments.status,
        origin: listings.origin,
        paid: sql<boolean>`exists (
          select 1 from ${payments}
          where ${payments.shipmentId} = ${shipments.id}
            and ${payments.status} = 'captured'
        )`,
      })
      .from(shipments)
      .innerJoin(listings, eq(listings.id, shipments.listingId))
      .where(eq(shipments.id, shipmentId));
    return row;
  },

  /** The carrier's business phone, from their approved file. */
  async carrierPhone(carrierUserId: string) {
    const [row] = await db
      .select({ name: user.name, phone: carriers.contactPhone })
      .from(carriers)
      .innerJoin(user, eq(user.id, carriers.userId))
      .where(eq(carriers.userId, carrierUserId));
    return row;
  },

  /** The requester's own phone. Never the relative's. */
  async requesterPhone(userId: string) {
    const [row] = await db
      .select({ name: user.name, phone: userContactDetails.phone })
      .from(user)
      .leftJoin(userContactDetails, eq(userContactDetails.userId, user.id))
      .where(eq(user.id, userId));
    return row;
  },
};
