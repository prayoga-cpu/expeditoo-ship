"use client";

import { PiggyBank, RefreshCw, Wallet, WalletMinimal } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import {
  useRequestWithdrawal,
  useWithdrawalBalance,
} from "../hooks/useWithdrawals";
import type { WithdrawalBalance, Withdrawal } from "../api/withdrawals.api";
import { AutoPayoutCard } from "./AutoPayoutCard";

/** Theme tokens, so the badge reads in light and dark alike. */
const TONE: Record<Withdrawal["status"], string> = {
  requested: "tone-warning",
  approved: "bg-primary/15 text-primary border-primary/30",
  paid: "tone-success",
  rejected: "tone-danger",
};

/**
 * What stands between this driver and their first euro.
 *
 * An empty balance has one cause per application state, and only one of them
 * is "go and bid on something". Telling an unapproved applicant to browse the
 * job board sends them to a board they cannot bid on, so the advice is chosen
 * rather than generic (carrier_earnings_empty_state_spec.md §3).
 */
const NEXT_STEP: Record<
  NonNullable<WithdrawalBalance["carrierStatus"]> | "none",
  { key: string; href: string }
> = {
  approved: { key: "approved", href: "/expedion" },
  submitted: { key: "underReview", href: "/carrier/application" },
  under_review: { key: "underReview", href: "/carrier/application" },
  draft: { key: "draft", href: "/carrier/application" },
  rejected: { key: "blocked", href: "/carrier/application" },
  suspended: { key: "blocked", href: "/carrier/application" },
  deregistered: { key: "blocked", href: "/carrier/application" },
  none: { key: "none", href: "/carrier/application" },
};

/**
 * What the driver has earned, and the two ways it reaches them.
 *
 * Every payment is captured into the platform's account. A driver who
 * switched the automatic transfer on (`AutoPayoutCard`) is sent each delivery
 * paid on Expeditop by the hourly release; anything else — and everything,
 * for a driver who has not — is a withdrawal request an operator answers by
 * hand. The copy says which of the two applies rather than implying an
 * instant transfer (automatic_payouts_spec.md §4).
 */
export function WithdrawalPanel() {
  const t = useTranslations("withdrawals");
  const format = useFormatter();
  const { data, isLoading, isError, refetch, isRefetching } =
    useWithdrawalBalance();
  const request = useRequestWithdrawal();

  if (isLoading) return <PageLoader />;

  // A failed balance call used to `return null`, which rendered the driver an
  // entirely blank screen — no heading, no error, nothing to retry. The page
  // stayed blank for as long as the endpoint was broken and said nothing about
  // why, so the only way to find out was the browser console.
  if (isError || !data) {
    return (
      <CenteredEmptyState
        icon={WalletMinimal}
        title={t("loadFailed")}
        description={t("loadFailedHint")}
        variant="page"
      >
        <Button
          type="button"
          variant="outline"
          disabled={isRefetching}
          onClick={() => refetch()}
        >
          <RefreshCw
            className={cn("h-4 w-4", isRefetching && "animate-spin")}
          />
          {t("retry")}
        </Button>
      </CenteredEmptyState>
    );
  }

  const open = data.openRequest;
  const autoPayout = (
    <AutoPayoutCard
      state={data.autoPayout}
      holdHours={data.autoPayoutHoldHours}
      approved={data.carrierStatus === "approved"}
    />
  );

  // Nothing has ever landed here. The card would say "€0.00 — from no
  // deliveries" over a greyed-out button, which is a fact and a dead end; say
  // instead what would put money in it. `hasEverEarned` rather than
  // `deliveries`, so a driver whose payouts are already claimed by an open
  // withdrawal is not told they have never earned (§1.1).
  if (!data.hasEverEarned && !open && data.history.length === 0) {
    const step = NEXT_STEP[data.carrierStatus ?? "none"];

    return (
      <div className="space-y-6">
        <CenteredEmptyState
          icon={PiggyBank}
          title={t("emptyTitle")}
          description={t(`empty.${step.key}`)}
          variant="page"
        >
          <Button asChild>
            <Link href={step.href}>{t(`emptyCta.${step.key}`)}</Link>
          </Button>
        </CenteredEmptyState>
        {/* Before the first delivery too: the bank account is best given
            while there is nothing waiting on it. */}
        {autoPayout}
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-6">
      <Card className="p-3 sm:p-6">
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{t("available")}</p>
              <p className="font-mono text-3xl font-medium tabular-nums">
                {formatCurrency(data.availableCents)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("fromDeliveries", { count: data.deliveries })}
              </p>
            </div>
          </div>

          {data.heldCents > 0 && (
            <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
              {t("held", {
                amount: formatCurrency(data.heldCents),
                count: data.heldDeliveries,
              })}
            </p>
          )}

          {open ? (
            <div className="rounded-lg border border-border bg-input p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={TONE[open.status]}>
                  {t(`status.${open.status}`)}
                </Badge>
                <span className="font-mono tabular-nums">
                  {formatCurrency(open.amountCents)}
                </span>
                <span className="text-muted-foreground">
                  {format.dateTime(new Date(open.createdAt), {
                    dateStyle: "medium",
                  })}
                </span>
              </div>
              <p className="mt-2 text-muted-foreground">
                {t(`openHint.${open.status}`)}
              </p>
            </div>
          ) : (
            <Button
              type="button"
              disabled={!data.canRequest || request.isPending}
              onClick={() => request.mutate()}
            >
              {request.isPending ? t("requesting") : t("requestCta")}
            </Button>
          )}

          {!open && !data.canRequest && data.availableCents > 0 && (
            <p className="text-sm text-muted-foreground">
              {t("belowMinimum", {
                minimum: formatCurrency(data.minimumCents),
              })}
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            {t(data.autoPayout === "active" ? "footnoteAuto" : "footnote")}
          </p>
        </div>
      </Card>

      {autoPayout}

      {data.history.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("historyTitle")}</h2>
          {/* Rows edge to edge on a phone, cards from `sm` (RowList). */}
          <RowList className="space-y-2">
            {data.history.map((row) => (
              // A row at every width: status and amount left, date right.
              // `flex-row` replaces the primitive's `flex-col` (tailwind-merge);
              // it used to be `max-sm:` only, so from `sm` the row fell back
              // to a centred column (STATUS L2).
              <Card
                key={row.id}
                data-testid="withdrawal-row"
                className="flex flex-row flex-wrap items-center justify-between gap-3 p-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={TONE[row.status]}>
                    {t(`status.${row.status}`)}
                  </Badge>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(row.amountCents)}
                  </span>
                </div>
                <div className="text-right text-muted-foreground">
                  <div>
                    {format.dateTime(new Date(row.createdAt), {
                      dateStyle: "medium",
                    })}
                  </div>
                  {row.reference && (
                    <div className="font-mono text-xs">{row.reference}</div>
                  )}
                  {row.decisionNote && (
                    <div className="text-xs">{row.decisionNote}</div>
                  )}
                </div>
              </Card>
            ))}
          </RowList>
        </section>
      )}
    </div>
  );
}
