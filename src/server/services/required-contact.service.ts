import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js/min";

import { userContactDal } from "@/server/dal/user-contact.dal";
import { addressesService } from "@/server/services/addresses.service";
import { hasAnyRole } from "@/server/services/user.service";
import { UserContactError } from "@/server/services/user-contact.service";

// ========================================
// Required contact details — required_contact_spec.md
// ========================================

/**
 * A phone and an address, for every account that uses the app. The owner's
 * rule of 2026-12-11: « email, address, and phone is required. If registered
 * but hasn't filled, a popup that is required to continue ». The e-mail is the
 * account itself, so it is never missing.
 *
 * A driver file counts: its phone and address are `NOT NULL`, so a driver
 * with a file is never asked twice.
 */

/** The accounts that run the platform are not asked. */
const STAFF_ROLES = ["admin", "operator", "support", "finance"] as const;

const err = (code: string, status: number) => new UserContactError(code, status);

export const requiredContactSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .max(30)
      .refine((v) => isValidPhoneNumber(v, "FR"), "INVALID_PHONE")
      .optional(),
    address: z
      .object({
        street: z.string().trim().min(3).max(200),
        zip: z.string().trim().min(2).max(20),
        city: z.string().trim().min(1).max(100),
        country: z.string().trim().min(2).max(100),
      })
      .strict()
      .optional(),
  })
  .strict();

export interface RequiredContactStatus {
  complete: boolean;
  missing: { phone: boolean; address: boolean };
}

const DONE: RequiredContactStatus = {
  complete: true,
  missing: { phone: false, address: false },
};

async function read(userId: string): Promise<RequiredContactStatus> {
  const [phone, extra] = await Promise.all([
    userContactDal.phoneOf(userId),
    userContactDal.getForStaff(userId),
  ]);
  if (!extra) throw err("USER_NOT_FOUND", 404);

  const missing = {
    phone: !phone && !extra.carrierPhone,
    address: !extra.saved && !extra.carrierAddressLine,
  };
  return { complete: !missing.phone && !missing.address, missing };
}

export const requiredContactService = {
  /**
   * What this account still has to give. `borrowed` is an admin looking at
   * the account (impersonation): the popup is the owner's to answer, so a
   * borrowed session is never asked.
   */
  async status(userId: string, borrowed: boolean): Promise<RequiredContactStatus> {
    if (borrowed || (await hasAnyRole(userId, [...STAFF_ROLES]))) return DONE;
    return read(userId);
  },

  /**
   * Saves what was missing, and refuses an answer that leaves something out
   * (`REQUIRED_CONTACT_MISSING`). Never overwrites: a part the account
   * already has is ignored, so this is not a second way to edit a phone.
   */
  async complete(userId: string, input: unknown): Promise<RequiredContactStatus> {
    const data = requiredContactSchema.parse(input);
    const { missing } = await read(userId);

    if ((missing.phone && !data.phone) || (missing.address && !data.address)) {
      throw err("REQUIRED_CONTACT_MISSING", 400);
    }

    if (missing.phone && data.phone) {
      await userContactDal.upsertDetails(userId, { phone: data.phone });
    }
    if (missing.address && data.address) {
      // Stored as a saved address under the preset name, so it shows on the
      // profile and fills `/create` like any other (saved_addresses_spec.md).
      await addressesService.create(userId, {
        label: "home",
        ...data.address,
        isDefault: true,
      });
    }
    return read(userId);
  },
};
