import {
  pgTable,
  text,
  timestamp,
  integer,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { user } from "./users";
import { listings } from "./listings";
import { shipments } from "./shipments";
import { withdrawals } from "./withdrawals";

// ========================================
// Enums
// ========================================
// The client pays at booking, not on delivery: accepting an offer charges the
// card outright, so a payment goes "pending" -> "captured" in one step and
// delivery only settles what the driver is owed
// (docs/specs/payment_at_booking_spec.md).
//
// "authorising", "authorised" and "released" belong to the era when acceptance
// placed a manual-capture hold. Nothing writes them now. They stay in the enum
// because rows that predate the change still carry them, and a pgEnum value
// cannot be dropped while any row references it.

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "authorising",
  "authorised",
  "captured",
  "failed",
  "refunded",
  "released",
]);

/**
 * Who actually debited the client.
 *
 * `stripe` is a charge this platform made. `expedion` is a job that arrived
 * already paid: the Expedion client was charged in that app when they accepted
 * the quote, so awarding the escalated job here charges nobody and the row
 * records an amount with no PaymentIntent of ours.
 *
 * Not a restatement of `listings.origin`. That says where the job came from;
 * this says where the money moved. They agree today, and a reader who conflates
 * them will one day refund the wrong Stripe account.
 */
export const paymentSourceEnum = pgEnum("payment_source", [
  "stripe",
  "expedion",
  // Paid from the requester's balance (0065, wallet_spec.md). The money
  // reached this platform at the top-up; a refund goes back to the balance.
  "wallet",
]);

// ========================================
// Payments Table (Stripe)
// ========================================

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    // The shipper who pays.
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    stripePaymentIntentId: text("stripe_payment_intent_id").unique(),
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),

    amountCents: integer("amount_cents").notNull(),
    // The platform's cut, held at source — subtracted from what the carrier
    // is paid (see `payouts.amountCents`). The rate lives in one place,
    // `COMMISSION_RATE` in payments.service.ts. No rate is recorded per row,
    // so a row from before the rate last changed is told apart only by date
    // (ROADMAP.md §10).
    commissionCents: integer("commission_cents").notNull(),
    // An additive surcharge on top of `amountCents`, charged to the *client*
    // — unrelated to `commissionCents`, which comes out of the *carrier's*
    // side. Admin-configurable (`platform_settings.fee_basis_points`,
    // `platformSettingsService.getFeeBasisPoints`); zero unless set. Only
    // ever non-zero for `source: "stripe"` — an `expedion` charge happened in
    // Expedion's own Stripe account before this system knew about the job,
    // so fabricating a fee on it would corrupt what that row records.
    platformFeeCents: integer("platform_fee_cents").default(0).notNull(),
    currency: text("currency").default("eur").notNull(),
    status: paymentStatusEnum("status").default("pending").notNull(),
    source: paymentSourceEnum("source").default("stripe").notNull(),

    transferGroup: text("transfer_group"),
    failureReason: text("failure_reason"),

    // Context
    listingId: text("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    shipmentId: text("shipment_id").references(() => shipments.id, {
      onDelete: "set null",
    }),

    authorisedAt: timestamp("authorised_at"),
    capturedAt: timestamp("captured_at"),
    refundedAt: timestamp("refunded_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("payment_user_idx").on(table.userId),
    index("payment_stripe_pi_idx").on(table.stripePaymentIntentId),
    index("payment_shipment_idx").on(table.shipmentId),
    index("payment_status_idx").on(table.status),
    index("payment_source_idx").on(table.source),
  ]
);

// ========================================
// Payouts Table
// ========================================
// The carrier side of the money. Phase A records the intent; the actual
// Stripe Connect transfer is Phase C (ROADMAP.md §8).

export const payoutStatusEnum = pgEnum("payout_status", [
  "scheduled",
  "processing",
  "paid",
  "failed",
  "cancelled",
]);

export const payouts = pgTable(
  "payouts",
  {
    id: text("id").primaryKey(),
    // The carrier being paid.
    carrierId: text("carrier_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    shipmentId: text("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade" }),
    paymentId: text("payment_id").references(() => payments.id, {
      onDelete: "set null",
    }),

    // What the carrier receives: payment.amountCents - payment.commissionCents.
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").default("eur").notNull(),
    status: payoutStatusEnum("status").default("scheduled").notNull(),

    stripeTransferId: text("stripe_transfer_id"),
    failureReason: text("failure_reason"),

    /**
     * The withdrawal request this payout has been claimed by, if any.
     *
     * Null means earned and available. A payout is the driver's ledger of what
     * they are owed, not money that has moved — nothing on this path transfers
     * funds — so "available balance" is the sum of the rows where this is null.
     */
    withdrawalId: text("withdrawal_id").references(() => withdrawals.id, {
      onDelete: "set null",
    }),

    scheduledFor: timestamp("scheduled_for"),
    paidAt: timestamp("paid_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("payout_carrier_idx").on(table.carrierId),
    index("payout_shipment_idx").on(table.shipmentId),
    index("payout_status_idx").on(table.status),
  ]
);

// ========================================
// Relations
// ========================================

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  user: one(user, {
    fields: [payments.userId],
    references: [user.id],
  }),
  listing: one(listings, {
    fields: [payments.listingId],
    references: [listings.id],
  }),
  shipment: one(shipments, {
    fields: [payments.shipmentId],
    references: [shipments.id],
  }),
  payouts: many(payouts),
}));

export const payoutsRelations = relations(payouts, ({ one }) => ({
  carrier: one(user, {
    fields: [payouts.carrierId],
    references: [user.id],
  }),
  shipment: one(shipments, {
    fields: [payouts.shipmentId],
    references: [shipments.id],
  }),
  payment: one(payments, {
    fields: [payouts.paymentId],
    references: [payments.id],
  }),
}));

// ========================================
// Type Exports
// ========================================

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;
export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];
export type PaymentSource = (typeof paymentSourceEnum.enumValues)[number];

export type Payout = typeof payouts.$inferSelect;
export type InsertPayout = typeof payouts.$inferInsert;
export type PayoutStatus = (typeof payoutStatusEnum.enumValues)[number];
