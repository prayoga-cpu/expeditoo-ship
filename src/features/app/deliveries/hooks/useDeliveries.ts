"use client";

import { useQuery } from "@tanstack/react-query";
import { format, type Locale } from "date-fns";
import { useTranslations } from "next-intl";
import { useTabState } from "@/features/app/common/hooks";
import { useAuth } from "@/lib/auth-context";
import { useDateLocale } from "@/lib/hooks/useDateLocale";
import { routeTowns } from "@/lib/route-label";
import { deliveriesApi, type Shipment } from "../api/deliveries.api";
import type { DeliveryTab, DeliverySummaryView } from "../types";

/** Comma-separated for the route's `status` filter (split server-side). */
const TAB_STATUSES: Record<Exclude<DeliveryTab, "calendar">, string> = {
  active: "PENDING,ASSIGNED,PICKED_UP,IN_TRANSIT",
  past: "DELIVERED,CANCELLED",
};

export const deliveryKeys = {
  list: (tab: DeliveryTab) => ["deliveries", "list", tab] as const,
  detail: (id: string) => ["deliveries", "detail", id] as const,
  calendar: (from: string) => ["deliveries", "calendar", from] as const,
};

/**
 * The shipper-side tracking list. The API returns every shipment the caller
 * is a party to, so the same page also serves a carrier checking their runs -
 * the counterpart name is resolved relative to the viewer.
 */
export function useDeliveries() {
  const t = useTranslations("deliveries");
  const tLoad = useTranslations("common.loadError");
  const locale = useDateLocale();
  const { user } = useAuth();
  const { activeTab, setActiveTab } = useTabState<DeliveryTab>("active");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: deliveryKeys.list(activeTab),
    queryFn: () =>
      deliveriesApi.list({
        status: TAB_STATUSES[activeTab === "calendar" ? "active" : activeTab],
        limit: 50,
      }),
    // The calendar reads its own month (`useDeliveryCalendar`).
    enabled: activeTab !== "calendar",
  });

  const deliveries: DeliverySummaryView[] = (data?.items ?? []).map(
    (shipment) => toSummary(shipment, user?.id ?? null, t, locale)
  );

  return {
    activeTab,
    setActiveTab,
    deliveries,
    total: data?.total ?? 0,
    isLoading,
    isError,
    // A sentence of ours, never the server's: that one is English or a code.
    error: isError ? tLoad("description") : null,
    refetch,
  };
}

function toSummary(
  shipment: Shipment,
  viewerId: string | null,
  t: ReturnType<typeof useTranslations>,
  locale: Locale
): DeliverySummaryView {
  const towns = routeTowns(shipment);
  const counterpart =
    viewerId === shipment.shipperId ? shipment.carrier : shipment.shipper;

  return {
    id: shipment.id,
    title: shipment.listing?.title ?? t("card.defaultTitle"),
    reference: shipment.listing?.reference ?? null,
    status: shipment.status,
    pickupAddress: shipment.pickupAddress,
    dropoffAddress: shipment.dropoffAddress,
    pickupTown: towns.from,
    dropoffTown: towns.to,
    priceCents: shipment.priceCents,
    counterpartName: counterpart.name,
    dateLabel: shipment.scheduledPickup
      ? t("card.scheduled", {
          date: format(new Date(shipment.scheduledPickup), "d MMM HH:mm", { locale }),
        })
      : t("card.created", {
          date: format(new Date(shipment.createdAt), "d MMM yyyy", { locale }),
        }),
  };
}
