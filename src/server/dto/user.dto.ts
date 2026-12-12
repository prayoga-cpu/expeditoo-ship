import { z } from "zod";
import { CONTACT_POSTAL_CODE_PATTERN } from "@/lib/french-identifiers";
import { userRoleEnum } from "@/db/schema/users";
import { carrierStatusEnum } from "@/db/schema/carriers";

// ========================================
// User Role Enum
// ========================================

/**
 * Derived from the database enum rather than restated, because restating it is
 * how the two drifted apart. This listed the v1 goods-marketplace roles —
 * buyer, seller, auctioneer, transporter — none of which exist in
 * `userRoleEnum`. The effect was not cosmetic: admin role assignment validates
 * against this schema, so granting `carrier`, `driver`, `shipper`, `support` or
 * `finance` was rejected as invalid, while `transporter` passed validation and
 * then failed at the database. Deriving it means that cannot recur.
 */
export const userRoleSchema = z.enum(userRoleEnum.enumValues);

export type UserRole = z.infer<typeof userRoleSchema>;

// ========================================
// User Output (Profile)
// ========================================

export const userOutputSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  image: z.string().nullable(),
  emailVerified: z.boolean(),
  isVerified: z.boolean(),
  roles: z.array(userRoleSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type UserOutput = z.infer<typeof userOutputSchema>;

// ========================================
// User List Output (For Admin)
// ========================================

export const userListItemSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  image: z.string().nullable(),
  emailVerified: z.boolean(),
  isVerified: z.boolean(),
  banned: z.boolean(),
  // Set once the account is deleted; the row is kept (account_deletion_spec.md).
  deletedAt: z.date().nullable().optional(),
  roles: z.array(userRoleSchema),
  createdAt: z.date(),
  // Null until the user has actually signed in once; the admin table renders
  // that as "Never" rather than inventing a date.
  lastLoginAt: z.date().nullable(),
  // The nickname chosen at sign-up, shown beside the name in the admin tables.
  alias: z.string().nullable().optional(),
  // The phone the person gave (profile), else a driver's application phone;
  // null when there is none. Admin list only — see `usersDAL.getPhonesByUserIds`.
  phone: z.string().nullable(),
  // Which product the account was created in, so the table can label an
  // Expedion client apart from an EXPEDITOP driver.
  origin: z.enum(["expeditoo", "expedion"]),
  // Where the account's driver application stands, or null when it never
  // started one. An applicant holds no driver role until approval, so without
  // this the role column of an account waiting on staff reads blank.
  driverApplication: z.enum(carrierStatusEnum.enumValues).nullable(),
  // Why the server would refuse this action on this row, or null when it would
  // accept it — decided by account-policy.ts, so the menu cannot drift out of
  // step with the endpoints. A *code*, not a sentence: the table is FR/EN and
  // renders its own copy.
  impersonateBlocked: z.string().nullable(),
  deleteBlocked: z.string().nullable(),
  suspendBlocked: z.string().nullable(),
});

export type UserListItem = z.infer<typeof userListItemSchema>;

export const userListOutputSchema = z.object({
  users: z.array(userListItemSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
  totalPages: z.number(),
});

export type UserListOutput = z.infer<typeof userListOutputSchema>;

// ========================================
// Update Profile
// ========================================

export const updateProfileInputSchema = z.object({
  name: z.string().min(1, "Name must not be empty").trim().optional(),
  image: z.string().url("Invalid image URL").nullable().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;

export const updateProfileOutputSchema = z.object({
  success: z.boolean(),
  user: userOutputSchema.optional(),
  message: z.string().optional(),
});

export type UpdateProfileOutput = z.infer<typeof updateProfileOutputSchema>;

// ========================================
// Assign Role (Admin Only)
// ========================================

export const grantAddressSchema = z.object({
  addressLine: z.string().trim().min(1).max(300),
  city: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().regex(CONTACT_POSTAL_CODE_PATTERN, "INVALID_POSTAL_CODE"),
});

export type GrantAddress = z.infer<typeof grantAddressSchema>;

export const assignRoleInputSchema = z.object({
  userId: z.string().min(1, "Invalid user ID"),
  role: userRoleSchema,
  replace: z.boolean().optional(),
  // The driver's own address, asked when « Chauffeur interne » or
  // « Transporteur » is granted to someone with no driver file yet: the grant
  // creates the file, and a file has had an address since 2.101.0.
  address: grantAddressSchema.optional(),
});

export type AssignRoleInput = z.infer<typeof assignRoleInputSchema>;

export const assignRoleOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export type AssignRoleOutput = z.infer<typeof assignRoleOutputSchema>;

// ========================================
// Remove Role (Admin Only)
// ========================================

export const removeRoleInputSchema = z.object({
  userId: z.string().min(1, "Invalid user ID"),
  role: userRoleSchema,
});

export type RemoveRoleInput = z.infer<typeof removeRoleInputSchema>;

export const removeRoleOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export type RemoveRoleOutput = z.infer<typeof removeRoleOutputSchema>;

// ========================================
// Get User Query Parameters
// ========================================

export const getUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  // One role, or several separated by commas (« carrier,driver »): the Drivers
  // list is whoever holds either.
  role: z
    .string()
    .transform((value) => value.split(",").map((part) => part.trim()).filter(Boolean))
    .pipe(z.array(userRoleSchema).min(1))
    .optional(),
  emailVerified: z.enum(["true", "false"]).optional(),
  sortBy: z.enum(["createdAt", "name", "email"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type GetUserQuery = z.infer<typeof getUserQuerySchema>;

// ========================================
// Delete User (Admin Only)
// ========================================

export const deleteUserInputSchema = z.object({
  userId: z.string().min(1, "Invalid user ID"),
  reason: z.string().min(1, "Deletion reason is required").optional(),
});

export type DeleteUserInput = z.infer<typeof deleteUserInputSchema>;

export const deleteUserOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export type DeleteUserOutput = z.infer<typeof deleteUserOutputSchema>;

// ========================================
// User Statistics (For Profile/Admin)
// ========================================

export const userStatsSchema = z.object({
  totalListings: z.number().int().nonnegative(),
  totalPurchases: z.number().int().nonnegative(),
  totalSales: z.number().int().nonnegative(),
  totalDeliveries: z.number().int().nonnegative(),
  averageRating: z.number().min(0).max(5),
  totalReviews: z.number().int().nonnegative(),
  co2Saved: z.number().nonnegative(),
});

export type UserStats = z.infer<typeof userStatsSchema>;

export const userProfileWithStatsSchema = z.object({
  user: userOutputSchema,
  stats: userStatsSchema,
});

export type UserProfileWithStats = z.infer<typeof userProfileWithStatsSchema>;
