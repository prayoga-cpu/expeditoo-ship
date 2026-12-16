"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { NumericInput } from "@/components/ui/numeric-input";
import { PageLoader } from "@/components/ui/page-loader";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatCurrency } from "@/lib/currency";
import { NUMERIC_RULES, parseCents } from "@/lib/numeric-input";
import type { WalletOverview, WalletTransaction } from "../api/wallet.api";
import {
  useCancelTransfer,
  useConfirmTopup,
  useStartTopup,
  useWalletOverview,
} from "../hooks/useWallet";

const STATUS_TONE: Record<WalletTransaction["status"], string> = {
  pending: "tone-warning",
  completed: "tone-success",
  cancelled: "tone-neutral",
};

/**
 * « Mon portefeuille »: the balance, a top-up by card or by bank transfer, and
 * the history (wallet_spec.md §6). The balance pays a request from the accept
 * dialog; nothing here spends it.
 */
export function WalletScreen() {
  const t = useTranslations("wallet");
  const overview = useWalletOverview();
  useTopupReturn();

  if (overview.isLoading) return <PageLoader />;
  if (overview.isError || !overview.data) {
    return (
      <LoadErrorState
        onRetry={() => void overview.refetch()}
        back={{ href: "/profile", label: t("backToProfile") }}
      />
    );
  }

  const data = overview.data;
  const pending = data.transactions.filter(
    (row) => row.status === "pending" && row.method === "bank_transfer"
  );

  return (
    <div className="space-y-3 sm:space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="gap-1 p-3 sm:p-6">
        <p className="text-xs text-muted-foreground">{t("balance")}</p>
        <p className="font-mono text-2xl font-semibold tabular-nums" data-wallet-balance>
          {formatCurrency(data.balanceCents)}
        </p>
      </Card>

      <TopupForm data={data} />

      {pending.length > 0 && data.bankTransfer && (
        <Card className="gap-3 p-3 sm:p-6">
          <h2 className="text-base font-semibold sm:text-lg">{t("transfer.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("transfer.hint")}</p>
          <dl className="space-y-1 text-sm">
            <Fact label={t("transfer.holder")} value={data.bankTransfer.holder} />
            <Fact label="IBAN" value={data.bankTransfer.iban} mono />
            <Fact label="BIC" value={data.bankTransfer.bic} mono />
          </dl>
          <ul className="space-y-2">
            {pending.map((row) => (
              <PendingTransferRow key={row.id} row={row} />
            ))}
          </ul>
        </Card>
      )}

      <History rows={data.transactions} />
    </div>
  );
}

/** Back from Checkout: ask the server what Stripe says, once, then tidy the URL. */
function useTopupReturn() {
  const t = useTranslations("wallet");
  const params = useSearchParams();
  const router = useRouter();
  const confirm = useConfirmTopup();
  const done = useRef(false);
  const topupId = params.get("topup");
  const cancelled = params.get("cancelled");

  useEffect(() => {
    if (done.current || (!topupId && !cancelled)) return;
    done.current = true;
    if (cancelled) {
      toast.message(t("topup.cancelled"));
      router.replace("/profile/wallet", { scroll: false });
      return;
    }
    confirm.mutate(topupId as string, {
      onSuccess: (row) => {
        if (row.status === "completed") toast.success(t("topup.credited"));
        else toast.message(t("topup.processing"));
      },
      onError: () => toast.message(t("topup.processing")),
      onSettled: () => router.replace("/profile/wallet", { scroll: false }),
    });
  }, [topupId, cancelled, confirm, router, t]);
}

function TopupForm({ data }: { data: WalletOverview }) {
  const t = useTranslations("wallet");
  const start = useStartTopup();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"card" | "bank_transfer">("card");

  const cents = parseCents(amount);
  const { minCents, maxCents, balanceMaxCents } = data.limits;
  const problem =
    cents === null
      ? null
      : cents < minCents || cents > maxCents
        ? t("topup.range", { min: formatCurrency(minCents), max: formatCurrency(maxCents) })
        : data.balanceCents + cents > balanceMaxCents
          ? t("topup.ceiling", { max: formatCurrency(balanceMaxCents) })
          : null;
  const canSubmit = cents !== null && !problem && !start.isPending;

  const submit = () => {
    if (cents === null) return;
    start.mutate(
      { amountCents: cents, method },
      {
        onSuccess: (result) => {
          if (result.checkoutUrl) {
            window.location.assign(result.checkoutUrl);
            return;
          }
          setAmount("");
          toast.success(
            method === "bank_transfer" ? t("topup.transferCreated") : t("topup.credited")
          );
        },
      }
    );
  };

  return (
    <Card className="gap-3 p-3 sm:p-6">
      <h2 className="text-base font-semibold sm:text-lg">{t("topup.title")}</h2>
      <div className="space-y-1.5">
        <Label htmlFor="wallet-amount">{t("topup.amount")}</Label>
        <div className="relative sm:max-w-xs">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
            €
          </span>
          <NumericInput
            id="wallet-amount"
            rules={NUMERIC_RULES.MONEY}
            className="pl-8"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={Boolean(problem)}
            aria-describedby="wallet-amount-hint"
          />
        </div>
        <p id="wallet-amount-hint" className={problem ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {problem ?? t("topup.range", { min: formatCurrency(minCents), max: formatCurrency(maxCents) })}
        </p>
      </div>

      <RadioGroup
        value={method}
        onValueChange={(next) => setMethod(next === "bank_transfer" ? "bank_transfer" : "card")}
        aria-label={t("topup.method")}
        className="gap-2"
      >
        <Label htmlFor="wallet-card" className="flex items-center gap-3 rounded-lg border p-3 font-normal">
          <RadioGroupItem value="card" id="wallet-card" />
          <span>
            {t("topup.card")}
            <span className="block text-xs text-muted-foreground">{t("topup.cardHint")}</span>
          </span>
        </Label>
        {data.bankTransfer && (
          <Label htmlFor="wallet-transfer" className="flex items-center gap-3 rounded-lg border p-3 font-normal">
            <RadioGroupItem value="bank_transfer" id="wallet-transfer" />
            <span>
              {t("topup.transfer")}
              <span className="block text-xs text-muted-foreground">{t("topup.transferHint")}</span>
            </span>
          </Label>
        )}
      </RadioGroup>

      <div>
        <Button type="button" onClick={submit} disabled={!canSubmit} className="max-sm:w-full">
          {method === "card" ? t("topup.payByCard") : t("topup.createTransfer")}
        </Button>
      </div>
    </Card>
  );
}

function PendingTransferRow({ row }: { row: WalletTransaction }) {
  const t = useTranslations("wallet");
  const cancel = useCancelTransfer();
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
      <span className="min-w-0">
        <span className="font-semibold">{formatCurrency(row.amountCents)}</span>
        <span className="block text-xs text-muted-foreground">
          {t("transfer.reference")} <span className="font-mono text-foreground">{row.reference}</span>
        </span>
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={cancel.isPending}
        onClick={() => cancel.mutate(row.id)}
      >
        {t("transfer.cancel")}
      </Button>
    </li>
  );
}

function History({ rows }: { rows: WalletTransaction[] }) {
  const t = useTranslations("wallet");
  const format = useFormatter();
  const locale = useLocale();

  return (
    <Card className="gap-2 p-3 sm:p-6">
      <h2 className="text-base font-semibold sm:text-lg">{t("history.title")}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("history.empty")}</p>
      ) : (
        <ul className="divide-y divide-border" lang={locale}>
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="block truncate">
                  {t(`kind.${row.kind}`)}
                  {row.method ? ` · ${t(`method.${row.method}`)}` : ""}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {format.dateTime(new Date(row.createdAt), { dateStyle: "medium" })}
                  {row.status !== "completed" && (
                    <Badge variant="outline" className={`ml-2 ${STATUS_TONE[row.status]}`}>
                      {t(`status.${row.status}`)}
                    </Badge>
                  )}
                </span>
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {row.amountCents > 0 ? "+" : ""}
                {formatCurrency(row.amountCents)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono break-all" : undefined}>{value}</dd>
    </div>
  );
}
