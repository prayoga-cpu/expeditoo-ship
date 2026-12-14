import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js/min";
import { aliasSchema, namePartSchema } from "@/lib/person-name";

// ========================================
// Personal contact details — client_feedback_2026_10_spec.md §7b
// ========================================

/**
 * A phone as `PhoneInput` sends it (E.164), validated the way a job's contact
 * phone is on `/create`. An empty string clears it.
 */
const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === "" || isValidPhoneNumber(v, "FR"), "INVALID_PHONE");

/**
 * Every field optional: the card sends what it shows, and an absent key is
 * left as it is. A name part cannot be cleared — `user.name` is composed from
 * the two — only changed.
 */
export const updateUserContactSchema = z
  .object({
    firstName: namePartSchema.optional(),
    lastName: namePartSchema.optional(),
    alias: aliasSchema.optional(),
    phone: optionalPhone.optional(),
    phone2: optionalPhone.optional(),
    relativeName: z.string().trim().max(80).optional(),
    relativePhone: optionalPhone.optional(),
    relativePhone2: optionalPhone.optional(),
  })
  .strict();

export type UpdateUserContactInput = z.infer<typeof updateUserContactSchema>;

/** What the owner — or staff — reads back. Nobody else reads it at all. */
export interface UserContactView {
  name: string;
  firstName: string | null;
  lastName: string | null;
  alias: string | null;
  phone: string | null;
  phone2: string | null;
  relativeName: string | null;
  relativePhone: string | null;
  relativePhone2: string | null;
}

/**
 * What staff read on an account (staff_contact_spec.md §2): the owner's view,
 * plus the e-mail, the driver file's own phone and address, and a saved
 * address. `phone` stays the account's; the file's is beside it so a reader
 * can tell which is which.
 */
export interface StaffContactView extends UserContactView {
  email: string;
  driverFile: {
    status: string;
    kind: string;
    phone: string;
    address: string;
  } | null;
  /** The default saved address, or the most recent; null when there is none. */
  savedAddress: string | null;
}
