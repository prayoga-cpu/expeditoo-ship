import { index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./users";
import { payments } from "./payments";

export const WALLET_KINDS = ["topup", "payment", "refund"] as const;
export const WALLET_METHODS = ["card", "bank_transfer"] as const;
export const WALLET_STATUSES = ["pending", "completed", "cancelled"] as const;

export type WalletKind = (typeof WALLET_KINDS)[number];
export type WalletMethod = (typeof WALLET_METHODS)[number];
export type WalletStatus = (typeof WALLET_STATUSES)[number];

/**
 * The ledger of a requester's balance (0065, wallet_spec.md).
 *
 * The balance is not a column: it is the sum of the `completed` rows, so it
 * cannot drift from its own history. A top-up is positive, a payment negative,
 * a refund positive. A row is only ever updated to settle a pending top-up.
 * Kinds, methods and statuses are checked in SQL, not enums: a pgEnum value
 * cannot be dropped once a row carries it.
 */
export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: text("id").primaryKey(),
    // RESTRICT: an account is closed in place, never removed, and a ledger
    // must not vanish with a row (account_deletion_spec.md).
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    kind: text("kind").$type<WalletKind>().notNull(),
    method: text("method").$type<WalletMethod>(),
    amountCents: integer("amount_cents").notNull(),
    status: text("status").$type<WalletStatus>().default("pending").notNull(),
    // What the person writes on a bank transfer, and what support quotes.
    reference: text("reference").notNull(),
    stripeCheckoutSessionId: text("stripe_checkout_session_id"),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    paymentId: text("payment_id").references(() => payments.id, { onDelete: "restrict" }),
    note: text("note"),
    settledBy: text("settled_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    settledAt: timestamp("settled_at"),
  },
  (table) => [
    uniqueIndex("wallet_transactions_reference_idx").on(table.reference),
    uniqueIndex("wallet_transactions_session_idx").on(table.stripeCheckoutSessionId),
    // One payment and one refund per `payments` row: the refund's idempotency.
    uniqueIndex("wallet_transactions_payment_kind_idx").on(table.paymentId, table.kind),
    index("wallet_transactions_user_idx").on(table.userId, table.createdAt),
    index("wallet_transactions_pending_idx").on(table.status, table.method),
  ]
);

export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type InsertWalletTransaction = typeof walletTransactions.$inferInsert;
