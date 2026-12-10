"use client";

import { useQuery } from "@tanstack/react-query";
import { Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { deliveriesApi } from "../api/deliveries.api";

/**
 * The other party's phone, once the job is awarded and paid (phones_spec.md
 * §3). Before that the line says when it will appear; for anything else — a
 * cancelled run, an escalated job, no number on file — it says nothing, and
 * « Contacter » below stays the way to reach them.
 */
export function CounterpartPhone({ shipmentId }: { shipmentId: string }) {
  const t = useTranslations("deliveries.phone");
  const { data } = useQuery({
    queryKey: ["shipment-contact", shipmentId],
    queryFn: () => deliveriesApi.contact(shipmentId),
    staleTime: 60_000,
  });

  if (!data) return null;
  if (!data.available) {
    return data.reason === "not_paid" ? (
      <p className="text-xs text-muted-foreground">{t("afterPayment")}</p>
    ) : null;
  }

  return (
    <a
      href={`tel:${data.phone.replace(/\s+/g, "")}`}
      className="flex min-h-9 items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <Phone className="h-4 w-4 shrink-0" />
      <span className="sr-only">
        {t(data.counterpart === "carrier" ? "carrier" : "requester")}
      </span>
      {data.phone}
    </a>
  );
}
