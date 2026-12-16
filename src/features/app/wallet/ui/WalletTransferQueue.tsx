"use client";

import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { formatCurrency } from "@/lib/currency";
import { usePendingTransfers, useSettleTransfer } from "../hooks/useWallet";

/**
 * Finance's side of a bank-transfer top-up (wallet_spec.md §3.2): the
 * transfers announced and not yet seen on the statement. « Reçu » credits the
 * balance, and is the only thing that does. Draws nothing while none waits.
 */
export function WalletTransferQueue() {
  const t = useTranslations("wallet.queue");
  const format = useFormatter();
  const transfers = usePendingTransfers();
  const settle = useSettleTransfer();

  if (transfers.isLoading) return null;
  if (transfers.isError) {
    return <LoadErrorState variant="inline" onRetry={() => void transfers.refetch()} />;
  }
  const rows = transfers.data ?? [];
  if (rows.length === 0) return null;

  return (
    <section className="mt-8 space-y-3">
      <div>
        <h2 className="text-base font-semibold sm:text-lg">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id}>
            <Card className="flex-row flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  {formatCurrency(row.amountCents)}{" "}
                  <span className="font-mono font-normal">{row.reference}</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {row.userName} · {row.userEmail} ·{" "}
                  {format.dateTime(new Date(row.createdAt), { dateStyle: "medium" })}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={settle.isPending}
                  onClick={() => settle.mutate({ id: row.id, received: true })}
                >
                  {t("received")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={settle.isPending}
                  onClick={() => settle.mutate({ id: row.id, received: false })}
                >
                  {t("notReceived")}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
