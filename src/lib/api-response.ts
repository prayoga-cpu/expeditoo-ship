import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { OfferError } from "@/server/services/offers.service";
import { ListingError } from "@/server/services/listings.service";
import { ShipmentError } from "@/server/services/shipment.service";
import { PaymentError } from "@/server/services/payments.service";
import { WalletError } from "@/server/services/wallet.service";
import { ConfirmationError } from "@/server/services/shipment-confirmations.service";
import { CarrierError } from "@/server/services/carrier.service";
import { CarrierRouteError } from "@/server/services/carrier-routes.service";
import { CarrierDiscoveryError } from "@/server/services/carrier-discovery.service";
import { CarrierSearchError } from "@/server/services/carrier-search.service";
import { CarrierBankError } from "@/server/services/carrier-bank.service";
import { ChangeEmailError } from "@/server/services/change-email.service";
import { ListingImportError } from "@/server/services/listing-import.service";
import { EarningsError } from "@/server/services/earnings.service";
import { WithdrawalError } from "@/server/services/withdrawals.service";
import { InvoiceError } from "@/server/services/invoices.service";
import { ReviewError } from "@/server/services/reviews.service";
import { AdminError } from "@/server/services/admin.service";
import { AccountClosureError } from "@/server/services/account-closure.service";
import { ContactError } from "@/server/services/contact.service";
import { ExpedionClientError } from "@/server/services/expedion-clients.service";
import { ThreadOfferError } from "@/server/services/thread-offers.service";
import { StripeConnectError } from "@/server/services/stripe.service";
import { FeedbackError } from "@/server/services/feedback.service";
import { StorageError } from "@/server/services/storage/storage-error";
import { MapLinkError } from "@/server/services/map-link.service";
import { PlatformSettingsError } from "@/server/services/platform-settings.service";
import { UserContactError } from "@/server/services/user-contact.service";
import { CompanyIdentityError } from "@/server/services/company-identity.service";
import { StripeStatusError } from "@/server/services/stripe-status.service";
import { CronHealthError } from "@/server/services/cron-health.service";
import { RoutePlanError } from "@/server/services/route-planner.service";
import { RequestAssistantError } from "@/server/services/request-assistant.service";
import { SavedMessageError } from "@/server/services/saved-messages.service";
import { FavouriteError } from "@/server/services/favourites.service";

/**
 * Shared response shape for the REST layer.
 *
 * Routes stay thin (docs/rules.md §3.4) by delegating error translation here,
 * so a service's error codes are mapped in one place rather than re-derived in
 * each of the route handlers.
 */

/**
 * Keys no answer carries, whatever row a service handed back: a payment
 * provider's account, customer or transfer id, and anything that signs a
 * person in. A projection is still each service's job — this is the net under
 * it, for the day a join grows a column (stripe_connect_removed_spec.md §7).
 */
export const NEVER_SENT = new Set([
  "stripeAccountId",
  "stripeAccountStatus",
  "stripeCustomerId",
  "stripeTransferId",
  "ibanEnc",
  "bicEnc",
  "password",
  "accessToken",
  "refreshToken",
  "idToken",
  "sessionToken",
]);

export function withoutSecrets<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutSecrets) as T;
  if (value === null || typeof value !== "object") return value;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const kept: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    if (!NEVER_SENT.has(key)) kept[key] = withoutSecrets(inner);
  }
  return kept as T;
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(
    { success: true, data: withoutSecrets(data) },
    { status }
  );
}

export function fail(code: string, message: string, status: number) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status }
  );
}

export const unauthorised = () =>
  fail("UNAUTHENTICATED", "Authentication required", 401);

export function handleError(error: unknown, context: string) {
  if (
    error instanceof OfferError ||
    error instanceof ListingError ||
    error instanceof ShipmentError ||
    // Untranslated until 2026-08-29, so every payment failure on an accept
    // reached the client as a bare 500 and `useJobDetail`'s
    // PAYMENT_METHOD_REQUIRED branch could never fire.
    error instanceof PaymentError ||
    error instanceof ConfirmationError ||
    error instanceof CarrierError ||
    error instanceof CarrierRouteError ||
    error instanceof CarrierDiscoveryError ||
    error instanceof CarrierSearchError ||
    error instanceof CarrierBankError ||
    error instanceof WalletError ||
    error instanceof ChangeEmailError ||
    error instanceof ListingImportError ||
    error instanceof EarningsError ||
    error instanceof WithdrawalError ||
    error instanceof InvoiceError ||
    error instanceof ReviewError ||
    error instanceof AdminError ||
    error instanceof AccountClosureError ||
    error instanceof ContactError ||
    error instanceof ExpedionClientError ||
    error instanceof ThreadOfferError ||
    // Stripe refusing a request is a 4xx of Stripe's, not this server falling
    // over: untranslated, the payout onboarding call answered 500 and the
    // button had nothing to say.
    error instanceof StripeConnectError ||
    error instanceof FeedbackError ||
    error instanceof StorageError ||
    error instanceof MapLinkError ||
    error instanceof PlatformSettingsError ||
    error instanceof UserContactError ||
    error instanceof CompanyIdentityError ||
    error instanceof StripeStatusError ||
    error instanceof CronHealthError ||
    error instanceof RoutePlanError ||
    error instanceof RequestAssistantError ||
    error instanceof SavedMessageError ||
    error instanceof FavouriteError
  ) {
    return fail(error.code, error.message, error.status);
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          issues: error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
      },
      { status: 400 }
    );
  }

  console.error(`${context}:`, error);
  return fail("INTERNAL_ERROR", "Something went wrong", 500);
}
