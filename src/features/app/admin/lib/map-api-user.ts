import { primaryRole } from "@/lib/primary-role";

import type { User } from "../types";

/**
 * The shape `/api/admin/users` returns for one user.
 */
export interface ApiUser {
  id: string;
  name?: string;
  email: string;
  roles?: string[];
  emailVerified?: boolean;
  banned?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  lastLoginAt?: string | null;
  alias?: string | null;
  phone?: string | null;
  origin?: "expeditoo" | "expedion";
  driverApplication?: User["driverApplication"];
  impersonateBlocked?: string | null;
  deleteBlocked?: string | null;
  suspendBlocked?: string | null;
}

/**
 * Status, in precedence order.
 *
 * `banned` is checked first on purpose. Both admin tables used to derive this
 * from `emailVerified` alone, so a suspended user with a verified address --
 * which is every suspended user worth suspending -- displayed as "active".
 */
function status(user: ApiUser): User["status"] {
  // A deleted account is also `banned`, so this comes first.
  if (user.deletedAt) return "deleted";
  if (user.banned) return "suspended";
  if (!user.emailVerified) return "pending";
  return "active";
}

/** One mapper for both the users table and the drivers table. */
export function mapApiUser(user: ApiUser): User {
  return {
    id: user.id,
    // A nameless account is named by its e-mail, which every sentence that
    // interpolates `name` can carry; the table prints `admin.users.noName`
    // in its place rather than the address twice.
    name: user.name || user.email,
    email: user.email,
    // Shared with the sidebar switcher rather than ranked again here. The
    // local copy fell through to `roles[0]` for anything it did not name, and
    // that array's order is whatever the join returned — which is how a
    // support or finance account came to read "Shipper" in this table.
    role: primaryRole(user.roles ?? []),
    roles: user.roles ?? [],
    status: status(user),
    joinDate: user.createdAt
      ? new Date(user.createdAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    lastLoginAt: user.lastLoginAt ?? null,
    alias: user.alias ?? null,
    phone: user.phone ?? null,
    origin: user.origin ?? "expeditoo",
    driverApplication: user.driverApplication ?? null,
    // Undefined means an endpoint that does not send these yet, which is not
    // the same as "refused" — leave the action enabled and let the server have
    // the last word, since it always does.
    impersonateBlocked: user.impersonateBlocked ?? null,
    deleteBlocked: user.deleteBlocked ?? null,
    suspendBlocked: user.suspendBlocked ?? null,
  };
}
