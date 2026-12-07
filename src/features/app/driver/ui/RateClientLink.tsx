"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useCanReview } from "@/features/app/common/hooks/useCanReview";

/**
 * « Noter le client » on the driver's run page (T20). The review itself lives
 * on `/deliveries/[id]`, which already offers it to the carrier; this is the
 * door to it from the screen a driver actually has open when they press
 * « Livré ».
 *
 * Direct jobs only: an escalated job's owner is the Expedion system account,
 * and whether anything is rated there is the open half of T20 (STATUS §2).
 * Eligibility is the reviews service's answer, so a driver who is not the
 * carrier — not a party to the review — sees nothing.
 */
export function RateClientLink({
  shipmentId,
  status,
  origin,
}: {
  shipmentId: string;
  status: string;
  origin: "direct" | "expedion" | undefined;
}) {
  const t = useTranslations("deliveries.buttons");
  const shown = status === "DELIVERED" && origin === "direct";
  const { data: eligibility } = useCanReview(shipmentId, shown);

  if (!shown || !eligibility) return null;

  if (!eligibility.canReview) {
    if (eligibility.reason !== "ALREADY_REVIEWED") return null;
    return (
      <p className="tone-success flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold">
        <Star className="h-4 w-4 fill-current" />
        {t("reviewed")}
      </p>
    );
  }

  return (
    <Button asChild className="w-full gap-2">
      <Link href={`/deliveries/${shipmentId}`}>
        <Star className="h-4 w-4" />
        {t("rateShipper")}
      </Link>
    </Button>
  );
}
