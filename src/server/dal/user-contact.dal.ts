import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema/users";
import { userContactDetails } from "@/db/schema/user-contact-details";
import { carriers } from "@/db/schema/carriers";
import { addresses } from "@/db/schema/addresses";
import { desc } from "drizzle-orm";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The name parts on `user` and the phones in `user_contact_details`. */
export const userContactDal = {
  /** One account's names and phones; undefined when the account is gone. */
  async get(userId: string, tx: Executor = db) {
    const [row] = await tx
      .select({
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        alias: user.alias,
        phone: userContactDetails.phone,
        phone2: userContactDetails.phone2,
        relativeName: userContactDetails.relativeName,
        relativePhone: userContactDetails.relativePhone,
        relativePhone2: userContactDetails.relativePhone2,
      })
      .from(user)
      .leftJoin(userContactDetails, eq(userContactDetails.userId, user.id))
      .where(eq(user.id, userId));
    return row;
  },

  /**
   * What staff read beside the names and phones: the account's e-mail, the
   * driver file if one was saved, and the address the person keeps by default
   * (staff_contact_spec.md §2). Two reads; undefined when the account is gone.
   */
  async getForStaff(userId: string, tx: Executor = db) {
    const [row] = await tx
      .select({
        email: user.email,
        carrierStatus: carriers.status,
        carrierKind: carriers.kind,
        carrierPhone: carriers.contactPhone,
        carrierAddressLine: carriers.addressLine,
        carrierPostalCode: carriers.postalCode,
        carrierCity: carriers.city,
      })
      .from(user)
      .leftJoin(carriers, eq(carriers.userId, user.id))
      .where(eq(user.id, userId));
    if (!row) return undefined;

    const [saved] = await tx
      .select({
        street: addresses.street,
        zip: addresses.zip,
        city: addresses.city,
        country: addresses.country,
      })
      .from(addresses)
      .where(eq(addresses.userId, userId))
      .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt))
      .limit(1);

    return { ...row, saved: saved ?? null };
  },

  async updateNames(
    userId: string,
    data: Partial<Pick<typeof user.$inferInsert, "name" | "firstName" | "lastName" | "alias">>,
    tx: Executor = db
  ) {
    await tx.update(user).set(data).where(eq(user.id, userId));
  },

  /** The account's own phone, or null: all `PHONE_REQUIRED` asks. */
  async phoneOf(userId: string, tx: Executor = db): Promise<string | null> {
    const [row] = await tx
      .select({ phone: userContactDetails.phone })
      .from(userContactDetails)
      .where(eq(userContactDetails.userId, userId));
    return row?.phone ?? null;
  },

  /** One row per account, created on the first save. */
  async upsertDetails(
    userId: string,
    data: Partial<Pick<typeof userContactDetails.$inferInsert, "phone" | "phone2" | "relativeName" | "relativePhone" | "relativePhone2">
    >,
    tx: Executor = db
  ) {
    await tx
      .insert(userContactDetails)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: userContactDetails.userId,
        set: { ...data, updatedAt: new Date() },
      });
  },
};
