"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import { formatCurrency } from "@/lib/currency";
import {
  useDecideWithdrawal,
  useWithdrawalQueue,
} from "../hooks/useWithdrawals";
import type { ReviewRow } from "../api/withdrawals.api";
import { RefuseButton } from "./RefuseButton";
import { RevealBankAccount } from "./RevealBankAccount";

const TONE: Record<ReviewRow["status"], string> = {
  requested: "tone-warning",
  approved: "bg-primary/15 text-primary border-primary/30",
  paid: "tone-success",
  rejected: "tone-danger",
};

/**
 * The operator's side: who is asking, for how much, and the three answers.
 *
 * Approving does not move money — the transfer is made by hand — so the button
 * that records payment asks for its reference. A payment recorded with nothing
 * to reconcile it against is worse than one not recorded at all.
 */
export function WithdrawalQueue() {
  const t = useTranslations("withdrawals");
  const format = useFormatter();
  const [status, setStatus] = useState<string | undefined>("requested");
  const { data: rows, isLoading, isError, refetch } = useWithdrawalQueue(status);
  // Moved on by a colleague, a request leaves the « Demandé » list: show
  // every status, so the operator sees it as it now is — approved, its
  // *Refuse* asking first.
  const decide = useDecideWithdrawal({ onStatusChanged: () => setStatus(undefined) });
  const [reference, setReference] = useState<Record<string, string>>({});

  const filters = ["requested", "approved", "paid", "rejected"] as const;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("queueTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("queueSubtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Button
            key={f}
            type="button"
            size="sm"
            variant={status === f ? "default" : "outline"}
            onClick={() => setStatus(f)}
          >
            {t(`status.${f}`)}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={status === undefined ? "default" : "outline"}
          onClick={() => setStatus(undefined)}
        >
          {t("all")}
        </Button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        // Read as « nothing to pay », a failure hid every request a driver
        // was waiting on (no_dead_ends_spec.md §4).
        <LoadErrorState onRetry={() => void refetch()} />
      ) : !rows || rows.length === 0 ? (
        <CenteredEmptyState title={t("queueEmpty")} description={t("queueEmptyHint")} />
      ) : (
        // Rows edge to edge on a phone, cards from `sm` (RowList).
        <RowList className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id} className="p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={TONE[row.status]}>
                      {t(`status.${row.status}`)}
                    </Badge>
                    <span className="font-mono text-lg tabular-nums">
                      {formatCurrency(row.amountCents)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium">
                    {row.carrierName ?? row.carrierEmail}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {row.carrierEmail} ·{" "}
                    {format.dateTime(new Date(row.createdAt), {
                      dateStyle: "medium",
                    })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.ibanLast4
                      ? t("payTo", {
                          iban: row.ibanLast4,
                          bic: row.bicLast4 ?? "—",
                        })
                      : t("payToMissing")}
                    {row.accountHolder ? ` · ${row.accountHolder}` : ""}
                  </p>
                  {row.carrierRecordId && row.accountHolder && (
                    <RevealBankAccount carrierRecordId={row.carrierRecordId} />
                  )}
                  {row.reference && (
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {row.reference}
                    </p>
                  )}
                </div>

                {(row.status === "requested" || row.status === "approved") && (
                  <div className="flex w-full flex-col gap-2 sm:w-auto">
                    {/* Refuse stays on an approved row. A refund landing after
                        approval makes the request unpayable, and this is its
                        only way out — while it stays open the driver cannot
                        ask for anything else. There it asks first, since the
                        transfer may already have been made
                        (payout_safety_spec.md §4). */}
                    <div className="flex gap-2">
                      {row.status === "requested" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={decide.isPending}
                          onClick={() =>
                            decide.mutate({
                              id: row.id,
                              input: { action: "approve", seenStatus: "requested" },
                            })
                          }
                        >
                          {t("approve")}
                        </Button>
                      )}
                      <RefuseButton
                        row={row}
                        disabled={decide.isPending}
                        onRefuse={() =>
                          decide.mutate({
                            id: row.id,
                            // A row still showing « Demandé » refuses
                            // nothing a colleague has approved since.
                            input: {
                              action: "reject",
                              seenStatus: row.status === "approved" ? "approved" : "requested",
                            },
                          })
                        }
                      />
                    </div>
                    <div className="flex gap-2">
                      <Input
                        aria-label={t("referenceLabel")}
                        placeholder={t("referencePlaceholder")}
                        value={reference[row.id] ?? ""}
                        onChange={(e) =>
                          setReference((r) => ({ ...r, [row.id]: e.target.value }))
                        }
                        className="h-9 w-full sm:w-48"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={decide.isPending || !reference[row.id]?.trim()}
                        onClick={() =>
                          decide.mutate({
                            id: row.id,
                            input: {
                              action: "mark_paid",
                              reference: reference[row.id],
                            },
                          })
                        }
                      >
                        {t("markPaid")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </RowList>
      )}
    </div>
  );
}
