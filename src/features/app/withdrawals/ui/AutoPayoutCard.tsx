"use client";

import { useEffect, useRef } from "react";
import { Landmark } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { usePayoutDashboard, useStartAutoPayout } from "../hooks/useWithdrawals";
import type { WithdrawalBalance } from "../api/withdrawals.api";

type State = WithdrawalBalance["autoPayout"];

/**
 * Says once, after Stripe sends the driver back, where the activation stands
 * (`/carrier/withdrawals?stripe=return|error`), then drops the parameter so a
 * reload does not say it again.
 */
function useReturnNotice(state: State) {
  const t = useTranslations("withdrawals.auto.returned");
  const said = useRef(false);

  useEffect(() => {
    if (said.current) return;
    const url = new URL(window.location.href);
    const outcome = url.searchParams.get("stripe");
    if (!outcome) return;
    said.current = true;

    if (outcome === "error") toast.error(t("error"));
    else if (state === "active") toast.success(t("active"));
    else toast.info(t("pending"));

    url.searchParams.delete("stripe");
    window.history.replaceState(null, "", url);
  }, [state, t]);
}

/**
 * The automatic transfer: what it is, where it stands, and the one button
 * that moves it on (automatic_payouts_spec.md §4).
 *
 * A driver asked where their money arrives and found a request an operator
 * pays by hand, with a 20 € minimum (STATUS K1, 2026-12-10). This is the
 * other lane: they give Stripe their bank account once, and each delivery
 * paid on Expeditop is sent to them by the hourly release. Stripe holds the
 * IBAN; this platform never does.
 *
 * Offered to an approved carrier only, which is also what the service
 * requires. Someone who already opened an account keeps the card whatever
 * their application has become since, so they can still reach Stripe.
 */
export function AutoPayoutCard({
  state,
  holdHours,
  approved,
}: {
  state: State;
  holdHours: number;
  approved: boolean;
}) {
  const t = useTranslations("withdrawals.auto");
  const start = useStartAutoPayout();
  const dashboard = usePayoutDashboard();
  useReturnNotice(state);

  if (state === "off" && !approved) return null;

  const action = state === "active" ? dashboard : start;

  return (
    <Card data-testid="auto-payout" data-state={state} className="gap-3 p-3 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
          <Landmark className="h-5 w-5 text-muted-foreground" aria-hidden />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold sm:text-base">{t("title")}</h2>
            {state !== "off" && (
              <Badge
                variant="outline"
                className={state === "active" ? "tone-success" : "tone-warning"}
              >
                {t(`status.${state}`)}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {t(`body.${state}`, { hours: holdHours })}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant={state === "active" ? "outline" : "default"}
        disabled={action.isPending || action.isSuccess}
        onClick={() => action.mutate()}
      >
        {action.isPending || action.isSuccess ? t("opening") : t(`cta.${state}`)}
      </Button>
    </Card>
  );
}
