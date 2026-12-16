"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { listingsApi } from "../api/listings.api";
import { offersApi } from "@/features/app/offers/api/offers.api";
import { ApiError } from "@/lib/fetcher";

export const jobKeys = {
  detail: (id: string) => ["job", id] as const,
  offers: (id: string, sort: string) => ["job", id, "offers", sort] as const,
  carriers: (id: string) => ["job", id, "carriers"] as const,
};

export function useJobDetail(listingId: string) {
  return useQuery({
    queryKey: jobKeys.detail(listingId),
    queryFn: () => listingsApi.getById(listingId),
    enabled: Boolean(listingId),
    // The other party's counter-price or revised bid is not pushed (2.101.0,
    // B2): returning to the tab refreshes the page instead of showing a stale one.
    // "always", not `true`: `true` refetches only data older than the 60 s
    // stale time, so a tab opened a moment ago would still show nothing new.
    refetchOnWindowFocus: "always",
  });
}

export function useJobOffers(listingId: string, sort = "price_asc") {
  return useQuery({
    queryKey: jobKeys.offers(listingId, sort),
    queryFn: () => listingsApi.getOffers(listingId, sort),
    enabled: Boolean(listingId),
    refetchOnWindowFocus: "always",
  });
}

/** Payment failures that all mean the same thing to the requester. */
const PAYMENT_FAILURES = [
  "PAYMENT_CHARGE_FAILED",
  "PAYMENT_NOT_AUTHORISED",
  "PAYMENT_INTENT_MISMATCH",
];

/**
 * Accepting is the point of no return for the shipper: it awards the job,
 * rejects the other carriers and takes the payment. Both the job and its
 * offers are refetched so the UI reflects the new award immediately.
 *
 * `paymentIntentId` is the card authorised in `AcceptPaymentDialog`, which
 * awaits this mutation and so needs it to reject on failure.
 */
export function useAcceptOffer(listingId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("myJobs.detail.accept");

  return useMutation({
    mutationFn: ({
      offerId,
      slotId,
      paymentIntentId,
      payWith,
    }: {
      offerId: string;
      slotId?: string;
      paymentIntentId?: string;
      payWith?: "wallet";
    }) => offersApi.accept(offerId, slotId, paymentIntentId, payWith),
    onSuccess: (result) => {
      // Not "payment authorised": what happens next depends on the inlet. A
      // direct job is charged here, an escalated one was already paid in
      // Expedion and is never charged again (payment_at_booking_spec.md), so
      // the toast names the thing both have in common.
      toast.success(t(result.alreadyAccepted ? "alreadyAccepted" : "awarded"));
      queryClient.invalidateQueries({ queryKey: ["job", listingId] });
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.code === "LISTING_ALREADY_AWARDED"
          ? t("alreadyAwarded")
          : error instanceof ApiError && error.code === "PAYMENT_METHOD_REQUIRED"
            ? t("paymentMethodRequired")
            : error instanceof ApiError && PAYMENT_FAILURES.includes(error.code)
              ? t("paymentFailed")
              : t("failed");
      toast.error(message);
    },
  });
}
