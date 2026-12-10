"use client";

import { BackButton } from "@/components/ui/back-button";
import { LoadErrorState } from "@/components/ui/load-error-state";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Ban, BadgeCheck, FileText, HandCoins, Megaphone, Package, Repeat, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActiveAccessMode } from "@/lib/use-active-access-mode";
import { Card } from "@/components/ui/card";
import { PageLoader } from "@/components/ui/page-loader";
import { ApplicationStatusBanner } from "@/features/app/carrier/ui";
import { RequestsDigest } from "@/features/app/listing/ui/RequestViews";
import { useDriverDashboard } from "../hooks/useDriverDashboard";
import { useMyRequestStatus } from "../hooks/useMyRequestStatus";
import { CardConnectBanner } from "./CardConnectBanner";
import { routeStops } from "@/lib/route-label";
import type { Shipment } from "@/features/app/deliveries/api/deliveries.api";

/**
 * A single number with somewhere to go. Whole tile is the link, so the target
 * is reachable by tapping anywhere on it rather than only the label.
 *
 * Type on this page is one step up from the app's usual (2.91.0 #4/#28):
 * labels and body copy at 16px rather than 14px, card titles at 18px. It is
 * the first screen a driver reads on a phone, often at arm's length.
 */
function StatTile({
  href,
  label,
  value,
  icon: Icon,
  isLoading,
  alert = false,
}: {
  href: string;
  label: string;
  value: number;
  icon: typeof Package;
  isLoading: boolean;
  /** A count that wants attention, drawn in the danger tone (never a raw colour). */
  alert?: boolean;
}) {
  return (
    <Link href={href} className="block">
      <Card
        className={`h-full p-3 sm:p-4 transition-colors hover:bg-muted/50 ${alert ? "tone-danger" : ""}`}
      >
        <div className="flex items-start justify-between gap-2">
          <Icon className="h-5 w-5 text-primary" aria-hidden />
          <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden />
        </div>
        <p className="mt-3 font-mono text-2xl leading-none font-semibold tabular-nums">
          {isLoading ? "—" : value}
        </p>
        <p className="mt-1 text-base text-muted-foreground">{label}</p>
      </Card>
    </Link>
  );
}

/** The run the driver is physically doing, if there is one. */
function CurrentRunCard({ run }: { run: Shipment }) {
  const t = useTranslations("dashboard");
  const { from, to } = routeStops(run);

  return (
    <Card className="p-3 sm:p-5">
      <div className="flex items-center gap-2">
        <Truck className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="text-base sm:text-lg font-semibold">{t("currentRun.title")}</h2>
      </div>

      <p className="mt-3 font-medium">
        {run.listing?.title ?? t("currentRun.untitled")}
      </p>

      {/* Route, wrapped rather than truncated: an address the driver cannot
          read in full is worse than one that takes two lines. */}
      <p className="mt-1 text-base break-words text-muted-foreground">
        {from} → {to}
      </p>

      <Button asChild className="mt-4 w-full sm:w-auto">
        <Link href={`/deliveries/${run.id}`}>{t("currentRun.action")}</Link>
      </Button>
    </Card>
  );
}

/**
 * The driver's home screen.
 *
 * Replaces the job board that used to sit here. The board moved to /expedion
 * when Expedion escalation became the only inlet — a driver arriving at the app
 * needs to know where they stand before they need a list of work: whether they
 * are approved, what they are currently carrying, and what is waiting.
 */
export function DriverDashboard() {
  const t = useTranslations("dashboard");
  const {
    application,
    isApplicationLoading,
    isApproved,
    openJobCount,
    isOpenJobsLoading,
    tripJobCount,
    newJobCount,
    newJobsCapped,
    liveOfferCount,
    isOffersLoading,
    activeRuns,
    carriedRunCount,
    runEndingCount,
    currentRun,
    isRunsLoading,
    needsCardNudge,
    showDriverInvite,
    loadFailed,
    retry,
  } = useDriverDashboard();
  const { active: activeRequests } = useMyRequestStatus();
  const { mode, qualifiedModes, setMode } = useActiveAccessMode();
  // Approved to drive but browsing as a requester: the driver view is one tap.
  const canDrive = qualifiedModes.includes("carrier");
  const canSwitchToDriver = mode === "user" && canDrive;
  // Approved and able to drive: said once, as a badge in the header, instead of
  // a card between the numbers and the work. An approved account that has lost
  // its driver access keeps the banner, which is where that is explained.
  const showApprovedBadge = application?.status === "approved" && canDrive;

  if (isApplicationLoading) return <PageLoader />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-0 sm:p-6">
      <BackButton fallbackHref="/profile" className="-mb-2" />
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-base text-muted-foreground">{t("subtitle")}</p>
        </div>
        {showApprovedBadge && (
          <Badge className="tone-success shrink-0 gap-1.5 px-3 py-1.5 text-sm font-semibold">
            <BadgeCheck className="h-4 w-4" aria-hidden />
            {t("approvedBadge")}
          </Badge>
        )}
      </header>

      {loadFailed && <LoadErrorState variant="inline" onRetry={retry} />}

      {canSwitchToDriver && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-success/30 bg-success/10 p-3 sm:p-4">
          <p className="flex items-center gap-2 text-base font-medium">
            <Repeat className="h-4 w-4 shrink-0 text-success" aria-hidden />
            {t("switchToDriver.text")}
          </p>
          <Button size="sm" onClick={() => setMode("carrier")}>
            {t("switchToDriver.action")}
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {/* One screen serves a requester and a driver. A requester's first number
            is their own requests; the board total is the driver's. */}
        {mode === "user" ? (
          <StatTile
            href="/listings/me"
            label={t("stats.myRequests")}
            value={activeRequests.length}
            icon={Package}
            isLoading={false}
          />
        ) : tripJobCount !== null ? (
          // A driver with declared trips reads the jobs that lie on them — the
          // « missions sélectionnées » the client asked for (T3); the whole
          // board is one tap further, behind the same filter.
          <StatTile
            href="/expedion?mine=1"
            label={t("stats.tripJobs")}
            value={tripJobCount}
            icon={Package}
            isLoading={false}
          />
        ) : (
          <StatTile
            href="/expedion"
            label={t("stats.openJobs")}
            value={openJobCount}
            icon={Package}
            isLoading={isOpenJobsLoading}
          />
        )}
        {mode === "user" ? (
          <StatTile
            href="/deliveries"
            label={t("stats.activeRuns")}
            value={activeRuns.length}
            icon={Truck}
            isLoading={isRunsLoading}
          />
        ) : (
          <StatTile
            href="/carrier/trips?tab=active"
            label={t("stats.assignedRuns")}
            value={carriedRunCount}
            icon={Truck}
            isLoading={isRunsLoading}
          />
        )}
        {/* Only meaningful once approved — before that the query is disabled
            and the tile would sit permanently at zero. */}
        {isApproved && (
          <StatTile
            href="/carrier/offers"
            label={t("stats.liveOffers")}
            value={liveOfferCount}
            icon={HandCoins}
            isLoading={isOffersLoading}
          />
        )}
        {/* Only when there is something new: a red count, as the client asked,
            and nothing on a day without one. */}
        {mode === "carrier" && runEndingCount > 0 && (
          <StatTile
            href="/carrier/trips?tab=completed"
            label={t("stats.endedRuns")}
            value={runEndingCount}
            icon={Ban}
            isLoading={false}
            alert
          />
        )}
      </div>

      {newJobCount > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
          <p className="flex items-center gap-2 text-base font-medium">
            <Megaphone className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            {t("newJobs.text", { count: newJobCount, capped: newJobsCapped ? "yes" : "no" })}
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/expedion">{t("newJobs.action")}</Link>
          </Button>
        </Card>
      )}

      {needsCardNudge && <CardConnectBanner />}

      {application && !showApprovedBadge && (
        <ApplicationStatusBanner application={application} />
      )}

      {/* No application, and not here as a requester either: the only thing
          worth offering is the way in. Someone who has posted a request came
          to ship, and meets this invitation on a job page instead, when they
          want to deal (request_summary_spec.md §1). */}
      {showDriverInvite && (
        <Card className="p-3 sm:p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="text-base sm:text-lg font-semibold">{t("getStarted.title")}</h2>
          </div>
          <p className="mt-2 text-base text-muted-foreground">
            {t("getStarted.description")}
          </p>
          <Button asChild className="mt-4 w-full sm:w-auto">
            <Link href="/carrier/application">{t("getStarted.action")}</Link>
          </Button>
        </Card>
      )}

      {/* Every live request, one line each (§D1). */}
      <RequestsDigest jobs={activeRequests} />

      {currentRun && <CurrentRunCard run={currentRun} />}
    </div>
  );
}
