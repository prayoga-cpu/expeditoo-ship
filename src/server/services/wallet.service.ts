import { customAlphabet, nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";

import { db } from "@/db";
import { user } from "@/db/schema/users";
import type { WalletTransaction } from "@/db/schema/wallet";
import { appUrl } from "@/lib/app-url";
import { stripe } from "@/lib/stripe";
import { isMockPaymentsEnabled } from "@/lib/stripe/mock-payments";
import {
  WALLET_BALANCE_MAX_CENTS,
  WALLET_MAX_PENDING_TRANSFERS,
  WALLET_TOPUP_MAX_CENTS,
  WALLET_TOPUP_MIN_CENTS,
} from "@/lib/wallet";
import { walletDal } from "@/server/dal/wallet.dal";
import { userHasRole } from "@/server/dal/users.dal";
import type { StartTopupInput } from "@/server/dto/wallet.dto";

export class WalletError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
    this.name = "WalletError";
  }
}

const err = (code: string, status: number) => new WalletError(code, status);

/** What marks a Stripe object as a wallet top-up, for the webhook to find. */
export const WALLET_TOPUP_PURPOSE = "wallet_topup";

// No look-alikes (0/O, 1/I): the reference is typed by hand on a bank transfer.
const referenceCode = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", 8);
const newReference = () => `PF-${referenceCode()}`;

/**
 * Where a bank transfer is sent. Three variables, all or nothing: with any one
 * missing the bank-transfer lane is not offered at all, rather than asking
 * someone to wire money to half an address (wallet_spec.md §3.2).
 */
export function walletBankDetails() {
  const holder = process.env.WALLET_BANK_HOLDER?.trim();
  const iban = process.env.WALLET_BANK_IBAN?.trim();
  const bic = process.env.WALLET_BANK_BIC?.trim();
  return holder && iban && bic ? { holder, iban, bic } : null;
}

/** What the owner of the balance reads: never a Stripe id, never who settled. */
function toView(row: WalletTransaction) {
  return {
    id: row.id,
    kind: row.kind,
    method: row.method,
    amountCents: row.amountCents,
    status: row.status,
    reference: row.reference,
    createdAt: row.createdAt.toISOString(),
    settledAt: row.settledAt ? row.settledAt.toISOString() : null,
  };
}

export type WalletTransactionView = ReturnType<typeof toView>;

async function requireFinance(actorUserId: string) {
  const [admin, finance] = await Promise.all([
    userHasRole(actorUserId, "admin"),
    userHasRole(actorUserId, "finance"),
  ]);
  if (!admin && !finance) throw err("FORBIDDEN", 403);
}

async function assertRoom(userId: string, amountCents: number) {
  if (amountCents < WALLET_TOPUP_MIN_CENTS || amountCents > WALLET_TOPUP_MAX_CENTS) {
    throw err("TOPUP_AMOUNT_OUT_OF_RANGE", 422);
  }
  const balance = await walletDal.balance(userId);
  if (balance + amountCents > WALLET_BALANCE_MAX_CENTS) {
    throw err("WALLET_BALANCE_LIMIT", 422);
  }
}

async function startCardTopup(userId: string, amountCents: number) {
  const id = nanoid();
  const reference = newReference();

  // TODO(EXPEDITOO-TESTING): MOCK_PAYMENTS — no Checkout page; the balance is credited at once with no money behind it (docs/TESTING_MOCKS.md).
  if (isMockPaymentsEnabled()) {
    const row = await walletDal.insert({
      id,
      userId,
      kind: "topup",
      method: "card",
      amountCents,
      status: "completed",
      reference,
      settledAt: new Date(),
      note: "mock",
    });
    return { transaction: toView(row), checkoutUrl: null };
  }

  const [account] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  const row = await walletDal.insert({
    id,
    userId,
    kind: "topup",
    method: "card",
    amountCents,
    status: "pending",
    reference,
  });

  const metadata = { purpose: WALLET_TOPUP_PURPOSE, walletTransactionId: id, userId };
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: account?.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: amountCents,
          product_data: { name: `Portefeuille Expeditop ${reference}` },
        },
      },
    ],
    metadata,
    // On the intent too: `payment_intent.succeeded` is the event the webhook
    // endpoint is known to receive.
    payment_intent_data: { metadata },
    success_url: `${appUrl()}/profile/wallet?topup=${id}`,
    cancel_url: `${appUrl()}/profile/wallet?cancelled=${id}`,
  });

  await walletDal.attachSession(id, session.id);
  return { transaction: toView(row), checkoutUrl: session.url };
}

async function startBankTopup(userId: string, amountCents: number) {
  if (!walletBankDetails()) throw err("BANK_TRANSFER_UNAVAILABLE", 409);
  if ((await walletDal.countPendingTransfers(userId)) >= WALLET_MAX_PENDING_TRANSFERS) {
    throw err("TOO_MANY_PENDING_TRANSFERS", 409);
  }

  const row = await walletDal.insert({
    id: nanoid(),
    userId,
    kind: "topup",
    method: "bank_transfer",
    amountCents,
    status: "pending",
    reference: newReference(),
  });
  return { transaction: toView(row), checkoutUrl: null };
}

export const walletService = {
  async balance(userId: string) {
    return await walletDal.balance(userId);
  },

  async overview(userId: string) {
    const [balanceCents, rows] = await Promise.all([
      walletDal.balance(userId),
      walletDal.listForUser(userId),
    ]);
    return {
      balanceCents,
      transactions: rows.map(toView),
      bankTransfer: walletBankDetails(),
      limits: {
        minCents: WALLET_TOPUP_MIN_CENTS,
        maxCents: WALLET_TOPUP_MAX_CENTS,
        balanceMaxCents: WALLET_BALANCE_MAX_CENTS,
      },
    };
  },

  async startTopup(userId: string, input: StartTopupInput) {
    await assertRoom(userId, input.amountCents);
    return input.method === "card"
      ? await startCardTopup(userId, input.amountCents)
      : await startBankTopup(userId, input.amountCents);
  },

  /**
   * Called when the person lands back from Checkout. Asks Stripe, never the
   * URL: the query string is a string anyone can type. Credits at most once
   * (`settle` is a compare-and-set), so the webhook may have got there first.
   */
  async confirmCardTopup(userId: string, transactionId: string) {
    const row = await walletDal.getById(transactionId);
    if (!row || row.userId !== userId || row.kind !== "topup") throw err("TOPUP_NOT_FOUND", 404);
    if (row.status !== "pending" || row.method !== "card" || !row.stripeCheckoutSessionId) {
      return toView(row);
    }

    const session = await stripe.checkout.sessions.retrieve(row.stripeCheckoutSessionId);
    const paid =
      session.payment_status === "paid" &&
      session.amount_total === row.amountCents &&
      session.metadata?.walletTransactionId === row.id;
    if (!paid) return toView(row);

    const intentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null);
    const settled = await walletDal.settle(row.id, "completed", { stripePaymentIntentId: intentId });
    return toView(settled ?? (await walletDal.getById(row.id)) ?? row);
  },

  /**
   * The webhook's half. Returns whether the intent was a wallet top-up at
   * all, so the caller knows to stop looking for another owner.
   */
  async settleFromIntent(intent: Stripe.PaymentIntent): Promise<boolean> {
    if (intent.metadata?.purpose !== WALLET_TOPUP_PURPOSE) return false;

    const row = await walletDal.getById(intent.metadata.walletTransactionId ?? "");
    const matches =
      row &&
      row.kind === "topup" &&
      row.method === "card" &&
      row.userId === intent.metadata.userId &&
      intent.currency === "eur" &&
      intent.amount_received === row.amountCents;
    if (!matches) {
      console.error(
        JSON.stringify({ tag: "wallet", problem: "topup intent does not match its row", intent: intent.id })
      );
      return true;
    }

    await walletDal.settle(row.id, "completed", { stripePaymentIntentId: intent.id });
    return true;
  },

  /** The person gives up a bank transfer they have not sent. */
  async cancelOwnTransfer(userId: string, transactionId: string) {
    const row = await walletDal.getById(transactionId);
    if (!row || row.userId !== userId || row.method !== "bank_transfer") {
      throw err("TOPUP_NOT_FOUND", 404);
    }
    const cancelled = await walletDal.settle(row.id, "cancelled", { settledBy: userId });
    if (!cancelled) throw err("TOPUP_ALREADY_SETTLED", 409);
    return toView(cancelled);
  },

  // ---- finance ----

  async pendingTransfers(actorUserId: string) {
    await requireFinance(actorUserId);
    const rows = await walletDal.pendingTransfers();
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  },

  /**
   * Finance has seen the money arrive on the bank statement. This is the only
   * thing that credits a bank transfer, and it is a person's decision.
   */
  async settleTransfer(actorUserId: string, transactionId: string, received: boolean) {
    await requireFinance(actorUserId);
    const row = await walletDal.getById(transactionId);
    if (!row || row.method !== "bank_transfer" || row.kind !== "topup") {
      throw err("TOPUP_NOT_FOUND", 404);
    }
    const settled = await walletDal.settle(row.id, received ? "completed" : "cancelled", {
      settledBy: actorUserId,
    });
    if (!settled) throw err("TOPUP_ALREADY_SETTLED", 409);
    return { id: settled.id, status: settled.status };
  },
};
