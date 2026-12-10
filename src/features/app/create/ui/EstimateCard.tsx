"use client";

import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/currency";
import { usePriceSuggestion } from "../hooks/usePriceSuggestion";
import type { JobFormApi } from "../hooks/useJobForm";

/**
 * « Estimation du prix » on the Budget step (client_feedback_2026_10_31_spec.md
 * §4): the platform's rate card read as a range, and a way to take its middle
 * as the budget. Advice, not a price: the requester types their own, and the
 * carriers bid. Where the rate card does not apply it says so, and why.
 */
export function EstimateCard({ form }: { form: JobFormApi["form"] }) {
  const t = useTranslations("create.budget.estimate");
  const { setValue, watch } = form;
  const isMoving = watch("jobKind") === "moving";

  const { data: suggestion, isFetching } = usePriceSuggestion({
    pickup: watch("pickup") ?? {},
    dropoff: watch("dropoff") ?? {},
    jobKind: watch("jobKind"),
    quantity: watch("quantity") as string | number | undefined,
    weightBracket: watch("weightBracket"),
    exactWeightKg: watch("exactWeightKg") as string | undefined,
    sizeMode: watch("sizeMode"),
    sizePreset: watch("sizePreset"),
    lengthCm: watch("lengthCm") as string | undefined,
    widthCm: watch("widthCm") as string | undefined,
    heightCm: watch("heightCm") as string | undefined,
  });

  const euros = (cents: number) => formatCurrency(cents, { fractionDigits: 0 });

  if (!suggestion) {
    return (
      <p className="rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground sm:px-4 sm:py-3 sm:text-sm">
        {isFetching ? t("loading") : t(isMoving ? "moving" : "none")}
      </p>
    );
  }

  const middle = Math.round((suggestion.lowCents + suggestion.highCents) / 2 / 100);

  return (
    <div className="space-y-2 rounded-lg border bg-primary/5 px-3 py-2.5 sm:px-4 sm:py-3">
      <p className="text-sm font-medium text-muted-foreground">{t("title")}</p>
      <p className="font-mono text-2xl font-semibold tabular-nums">
        {euros(suggestion.lowCents)} – {euros(suggestion.highCents)}
      </p>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto p-0"
        onClick={() =>
          // Whole euros, digits only: a grouping space (« 1 000 ») is not
          // something the money box types.
          setValue("budgetEuros", String(middle), {
            shouldValidate: true,
            shouldDirty: true,
          })
        }
      >
        {t("use", { amount: euros(middle * 100) })}
      </Button>
      <p className="text-xs text-muted-foreground">{t("footnote")}</p>
    </div>
  );
}

const STEPS = ["offers", "choose", "payout"] as const;

/**
 * « Comment ça marche ? »: what happens after « Publier », in three lines, in
 * this platform's order — the requester pays when they accept an offer, and
 * the transporter is paid once the goods are delivered (spec §4). Folded, at
 * the top of the first step (R13): one line until someone wants the rest.
 */
export function HowItWorks() {
  const t = useTranslations("create.budget.howItWorks");

  return (
    <details className="group rounded-lg border px-3 py-2 sm:px-4 sm:py-3">
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        {t("title")}
        <ChevronDown
          aria-hidden
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <ol className="mt-2 space-y-1.5 sm:space-y-2">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-2 text-xs sm:gap-3 sm:text-sm">
            <span
              aria-hidden
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary sm:h-6 sm:w-6"
            >
              {index + 1}
            </span>
            <span className="pt-0.5">{t(step)}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
