import { db } from "@/db";
import { walletService } from "@/server/services/wallet.service";
import { paymentsService } from "@/server/services/payments.service";
import { expedionService } from "@/server/services/expedion.service";
import { user } from "@/db/schema/users";
import { stripe } from "@/lib/stripe";
import { stripeWebhookHeartbeatDal } from "@/server/dal/stripe-webhook-heartbeat.dal";
import { carriersDal } from "@/server/dal/carriers.dal";
import { appUrl } from "@/lib/app-url";
import { eq } from "drizzle-orm";
import type { Stripe } from "stripe";

// ========================================
// Errors
// ========================================

export class StripeConnectError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string
  ) {
    super(message ?? code);
    this.name = "StripeConnectError";
  }
}

const err = (code: string, status: number, message?: string) =>
  new StripeConnectError(code, status, message);

/** The shape every Stripe SDK rejection carries, narrowed from `unknown`. */
interface StripeFailure {
  type: string;
  message: string;
}

function asStripeFailure(error: unknown): StripeFailure | null {
  if (typeof error !== "object" || error === null) return null;

  const candidate = error as { type?: unknown; message?: unknown };
  if (typeof candidate.type !== "string") return null;
  if (!candidate.type.startsWith("Stripe")) return null;

  return {
    type: candidate.type,
    message: typeof candidate.message === "string" ? candidate.message : "",
  };
}

/**
 * Runs a Stripe call and tells Stripe's refusals apart from our own failures.
 *
 * Stripe answering 400 is not this server falling over, and reporting it as a
 * 500 is what left the payout button dead with nothing to say: the platform
 * account was restricted from opening connected accounts ("we've temporarily
 * restricted your ability to create this type of connected account"), which
 * only the platform owner can clear in the Stripe dashboard.
 *
 * Stripe's own prose names the *platform's* account and is written for whoever
 * reads that dashboard, so it stays in the server log and never reaches a
 * browser. Anything that is not a Stripe rejection — a network fault, a bug of
 * ours — is rethrown untouched and becomes the 500 it genuinely is.
 */
async function throughStripe<T>(
  context: string,
  call: () => Promise<T>
): Promise<T> {
  try {
    return await call();
  } catch (error) {
    const failure = asStripeFailure(error);
    if (!failure) throw error;

    console.error(`Stripe ${context} failed:`, failure.type, failure.message);

    if (failure.type === "StripeInvalidRequestError") {
      throw err("STRIPE_REQUEST_REJECTED", 422, "Stripe refused this request");
    }

    throw error;
  }
}

/**
 * The events `handleWebhook` acts on. The admin's Stripe check reads this to
 * say whether the endpoint in Stripe is subscribed to them
 * (launch_readiness_spec.md §B.2), so a new `case` below belongs here too.
 */
export const HANDLED_STRIPE_EVENTS = [
  "account.updated",
  "payment_intent.succeeded",
] as const;

/**
 * Stamps the last verified event so the admin can see Stripe reaching this
 * deployment (§B.4). Best effort: a failed stamp must never make Stripe retry
 * an event that was handled.
 */
async function recordHeartbeat(event: Stripe.Event) {
  try {
    await stripeWebhookHeartbeatDal.record({
      type: event.type,
      livemode: event.livemode,
      at: new Date(),
    });
  } catch (error) {
    console.error("[stripe-webhook] heartbeat not recorded", error);
  }
}

export const stripeService = {
  /**
   * Create or retrieve a Stripe Connect account for a user
   */
  async createConnectAccount(userId: string) {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, userId),
    });

    if (!userRecord) throw err("USER_NOT_FOUND", 404, "User not found");

    if (userRecord.stripeAccountId) {
      return userRecord.stripeAccountId;
    }

    // A payout account is for someone who is paid here: an approved carrier.
    // The route takes any session, so without this any account could open an
    // Express account in the platform's name (automatic_payouts_spec.md §2).
    const carrier = await carriersDal.getByUserId(userId);
    if (carrier?.status !== "approved") {
      throw err("CARRIER_NOT_APPROVED", 403, "Only an approved carrier can be paid");
    }

    // Create Express account (simplest for platforms)
    // Stripe will collect required info during onboarding
    const account = await throughStripe("accounts.create", () =>
      stripe.accounts.create({
        type: "express",
        email: userRecord.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          userId: userId,
        },
      })
    );

    // Save to DB
    await db
      .update(user)
      .set({
        stripeAccountId: account.id,
        stripeAccountStatus: "pending",
      })
      .where(eq(user.id, userId));

    return account.id;
  },

  /**
   * Get or Create Customer ID
   * Used for saving payment methods
   */
  async getOrCreateCustomer(userId: string) {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, userId),
    });

    if (!userRecord) throw new Error("User not found");

    if (userRecord.stripeCustomerId) {
      return userRecord.stripeCustomerId;
    }

    // Create new Customer
    const customer = await stripe.customers.create({
      email: userRecord.email,
      name: userRecord.name,
      metadata: { userId },
    });

    // Save to DB
    await db
      .update(user)
      .set({
        stripeCustomerId: customer.id,
      })
      .where(eq(user.id, userId));

    return customer.id;
  },

  /**
   * Create an account link for onboarding
   */
  async createAccountLink(accountId: string) {
    const accountLink = await throughStripe("accountLinks.create", () =>
      stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${appUrl()}/api/stripe/connect/refresh`,
        return_url: `${appUrl()}/api/stripe/connect/return`,
        type: "account_onboarding",
      })
    );

    return accountLink.url;
  },

  /**
   * Create a login link to Stripe Express Dashboard
   * User can manage payout settings, view transactions, etc.
   */
  async createDashboardLink(userId: string) {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, userId),
      columns: { stripeAccountId: true, stripeAccountStatus: true },
    });

    // Typed, like `createConnectAccount`'s refusals: an untyped Error falls
    // through `handleError` to a 500, and "you have not connected an account
    // yet" is the caller's state, not this server failing.
    if (!userRecord?.stripeAccountId) {
      throw err("STRIPE_ACCOUNT_MISSING", 409, "No Stripe account connected");
    }

    if (userRecord.stripeAccountStatus !== "active") {
      throw err(
        "STRIPE_ACCOUNT_NOT_READY",
        409,
        "Stripe onboarding is not finished"
      );
    }

    const loginLink = await stripe.accounts.createLoginLink(
      userRecord.stripeAccountId
    );

    return loginLink.url;
  },

  /**
   * Handle Webhook Events (Account updates, Payment Intents)
   */
  async handleWebhook(body: string, sig: string) {
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (failure) {
      const reason =
        failure instanceof Error ? failure.message : String(failure);
      throw new Error(`Webhook signature verification failed: ${reason}`);
    }

    await recordHeartbeat(event);

    switch (event.type) {
      // 1. Account Updated (Onboarding status)
      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        if (account.metadata?.userId) {
          const isEnabled = account.charges_enabled && account.payouts_enabled;
          await db
            .update(user)
            .set({
              stripeAccountStatus: isEnabled ? "active" : "restricted",
            })
            .where(eq(user.id, account.metadata.userId));
        }
        break;
      }

      // 2. Payment Succeeded: settle the charge, and nothing else
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const transferGroup = paymentIntent.transfer_group;

        // A wallet top-up paid through Checkout (wallet_spec.md §3.1). First,
        // and exclusive: it is neither a job's charge nor an Expedion quote.
        if (await walletService.settleFromIntent(paymentIntent)) break;

        if (transferGroup) {
          // Through the service, never with a bare UPDATE here. This wrote no
          // `capturedAt` and had no status predicate, so it settled payments
          // outside every service — raising no document — and a retry arriving
          // after a refund turned the refunded row back into a captured one
          // (docs/specs/invoice_at_payment_spec.md §2).
          //
          // The driver's payout is not written here. It was, and since the
          // client pays at booking the capture is the award: pay for a job
          // nobody had driven yet, withdrawable at once. The driver is owed
          // at delivery, and `settleDelivery` is the only writer
          // (payout_safety_spec.md §1).
          await paymentsService.captureByIntent(paymentIntent.id);
          break;
        }

        // A charge the Expedion app took for a quote: its Checkout session
        // stamps the quote id on the intent (`recordID`, `devisId`).
        const quoteId =
          paymentIntent.metadata?.recordID || paymentIntent.metadata?.devisId;
        if (quoteId) {
          const outcome = await expedionService.recordStripePayment({
            quoteId,
            intentId: paymentIntent.id,
            amountCents: paymentIntent.amount_received,
          });
          if (outcome !== "marked") {
            console.log(
              JSON.stringify({ tag: "stripe-webhook", expedion: outcome, intent: paymentIntent.id })
            );
          }
        }
        break;
      }
    }
  },

  /**
   * Explicitly check account status (for sync after return)
   */
  async checkAccountStatus(userId: string) {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, userId),
      columns: { stripeAccountId: true },
    });

    if (!userRecord?.stripeAccountId) {
      console.log("CheckAccountStatus: No stripeAccountId for user", userId);
      return;
    }

    const account = await stripe.accounts.retrieve(userRecord.stripeAccountId);
    if (!account) {
      console.log(
        "CheckAccountStatus: Stripe account not found",
        userRecord.stripeAccountId
      );
      return;
    }

    const isEnabled = account.charges_enabled && account.payouts_enabled;
    const status = isEnabled ? "active" : "restricted";

    console.log("CheckAccountStatus Result:", {
      id: account.id,
      charges_enabled: account.charges_enabled,
      payouts_enabled: account.payouts_enabled,
      details_submitted: account.details_submitted,
      status,
    });

    await db
      .update(user)
      .set({
        stripeAccountStatus: status,
      })
      .where(eq(user.id, userId));

    return status;
  },

  /**
   * The Stripe customer this user already has, or null.
   *
   * Reading a user's cards must not bring a customer into existence. Both
   * screens below load from a `useEffect` on mount, so `getOrCreateCustomer`
   * here meant that merely opening the payments page created a real Stripe
   * Customer and stamped `stripeCustomerId` on the row -- a write performed by
   * a GET, on behalf of someone who had not asked for anything.
   */
  async findCustomer(userId: string): Promise<string | null> {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, userId),
    });

    if (!userRecord) throw new Error("User not found");

    return userRecord.stripeCustomerId ?? null;
  },

  /**
   * List Saved Payment Methods
   */
  async listPaymentMethods(userId: string) {
    const customerId = await this.findCustomer(userId);

    // No customer means no saved cards. That is the answer, not an error.
    if (!customerId) return [];

    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: "card",
    });

    return paymentMethods.data;
  },

  /**
   * Detach (Delete) Payment Method
   */
  async detachPaymentMethod(userId: string, paymentMethodId: string) {
    const customerId = await this.findCustomer(userId);

    if (!customerId) {
      throw new Error("Unauthorized to delete this payment method");
    }

    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

    if (paymentMethod.customer !== customerId) {
      throw new Error("Unauthorized to delete this payment method");
    }

    await stripe.paymentMethods.detach(paymentMethodId);
  },

  /**
   * Create Setup Intent (Forwarding Future Usage)
   * Used for "Add Card" functionality
   */
  async createSetupIntent(userId: string) {
    const customerId = await this.getOrCreateCustomer(userId);

    const setupIntent = await stripe.setupIntents.create({
      customer: customerId,
      usage: "off_session", // We want to use this card later without user present
      payment_method_types: ["card"], // Restrict to cards only for cleaner UI
    });

    return {
      clientSecret: setupIntent.client_secret,
    };
  },
};
