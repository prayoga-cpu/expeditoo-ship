"use client";

import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { RowList } from "@/components/ui/row-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageLoader } from "@/components/ui/page-loader";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { matchesStage, stagesFor, type Stage } from "../lib/stage-filter";
import { DeliveriesCalendar } from "./DeliveriesCalendar";
import { DeliveryCard } from "./DeliveryCard";
import type { DeliverySummaryView, DeliveryTab } from "../types";

interface DeliveriesProps {
  activeTab: DeliveryTab;
  deliveries: DeliverySummaryView[];
  onTabChange: (tab: DeliveryTab) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry: () => void;
}

/** The tracking list, split into in-flight and settled shipments. */
export function Deliveries({
  activeTab,
  deliveries,
  onTabChange,
  isLoading = false,
  error = null,
  onRetry,
}: DeliveriesProps) {
  const t = useTranslations("deliveries");
  const next = useTranslations("common.nextSteps");
  const [stage, setStage] = useState<Stage>("all");
  // A stage belongs to a tab: leaving the tab leaves its filter.
  useEffect(() => setStage("all"), [activeTab]);
  const stages = stagesFor(activeTab);
  const shown = deliveries.filter((d) => matchesStage(d.status, stage));

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col p-0 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("title")}</h1>

      <Tabs
        value={activeTab}
        onValueChange={(value) => onTabChange(value as DeliveryTab)}
        className="mt-4 flex flex-1 flex-col"
      >
        <TabsList>
          <TabsTrigger value="active">{t("tabs.active")}</TabsTrigger>
          <TabsTrigger value="past">{t("tabs.past")}</TabsTrigger>
          <TabsTrigger value="calendar">{t("tabs.calendar")}</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="flex flex-1 flex-col gap-3 pt-4">
          {stages.length > 0 && !isLoading && !error && deliveries.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filters.label")}>
              {stages.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={stage === value ? "default" : "outline"}
                  aria-pressed={stage === value}
                  onClick={() => setStage(value)}
                >
                  {t(`filters.${value}`)}
                </Button>
              ))}
            </div>
          )}
          {activeTab === "calendar" ? (
            <DeliveriesCalendar />
          ) : isLoading ? (
            <PageLoader />
          ) : error ? (
            <LoadErrorState
              variant="page"
              title={t("errors.loadFailed")}
              description={error}
              onRetry={onRetry}
            />
          ) : shown.length > 0 ? (
            // Rows edge to edge on a phone, cards from `sm` (RowList).
            <RowList className="flex flex-col gap-3">
              {shown.map((delivery) => (
                <DeliveryCard key={delivery.id} delivery={delivery} />
              ))}
            </RowList>
          ) : deliveries.length > 0 ? (
            // A filter that matches nothing leads back to the whole list.
            <CenteredEmptyState variant="page" icon={PackageOpen} title={t("filters.none")}>
              <Button variant="outline" onClick={() => setStage("all")}>
                {t("filters.all")}
              </Button>
            </CenteredEmptyState>
          ) : (
            <CenteredEmptyState
              variant="page"
              icon={PackageOpen}
              title={
                activeTab === "active" ? t("tabs.noActive") : t("tabs.noPast")
              }
              description={
                activeTab === "active"
                  ? t("tabs.noActiveDesc")
                  : t("tabs.noPastDesc")
              }
            >
              {/* A delivery starts as a request (no_dead_ends_spec.md §5). */}
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link href="/create">{next("newRequest")}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/listings/me">{next("myRequests")}</Link>
                </Button>
              </div>
            </CenteredEmptyState>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
