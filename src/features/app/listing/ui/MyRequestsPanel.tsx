"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { ClipboardList, HandCoins, Plus, TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { RowList } from "@/components/ui/row-list";
import { formatCurrency } from "@/lib/currency";
import { useMyRequests } from "../hooks/useMyRequests";
import { RequestSummary } from "./RequestSummary";
import { UnreadBadge, UnreadMessagesLink } from "./UnreadMessages";
import { ListingReference } from "./ListingReference";
import { UrgencyBadge } from "./UrgencyBadge";
import { DraftActions } from "./DraftActions";
import { RequestActions } from "./RequestActions";
import {
  RequestCompactRow,
  RequestTile,
  RequestViewSwitcher,
  useRequestView,
} from "./RequestViews";

// The map pulls in MapLibre; only a viewer who picks the map view loads it.
const RequestsMap = dynamic(
  () => import("./RequestsMap").then((m) => m.RequestsMap),
  { ssr: false, loading: () => <PageLoader /> }
);
import { STATUS_TONE, awaitsChoice, displayStatus } from "../statusTone";
import type { Job, ListingStatus } from "../types";

/**
 * What the filter offers. `in_progress` is a valid status for old data and
 * still reads « En cours » on a row, but nothing writes it any more
 * (`listings.service.ts` leaves an awarded job `awarded` until it completes),
 * so a filter on it always answered « nothing » (client feedback of
 * December, X6).
 */
export const REQUEST_FILTER_STATUSES: ListingStatus[] = [
  "draft",
  "scheduled",
  "open",
  "awarded",
  "completed",
  "cancelled",
  "expired",
];

/** Every request the caller has posted, in any state. */
export function MyRequestsPanel() {
  const t = useTranslations("myJobs");
  const next = useTranslations("common.nextSteps");
  const [status, setStatus] = useState<ListingStatus | "all">("all");
  const {
    data: jobs,
    isLoading,
    isError,
    refetch,
  } = useMyRequests(status === "all" ? undefined : status);
  const { view, setView } = useRequestView("detailed", { phoneFallback: "cards" });

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <RequestViewSwitcher view={view} onChange={setView} />
        <Select
          value={status}
          onValueChange={(value) => setStatus(value as ListingStatus | "all")}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.all")}</SelectItem>
            {REQUEST_FILTER_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`status.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button asChild>
          <Link href="/create">
            <Plus className="h-4 w-4" />
            {t("postJob")}
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        <LoadErrorState variant="page" title={t("loadFailed")} onRetry={() => void refetch()} />
      ) : !jobs || jobs.length === 0 ? (
        <CenteredEmptyState
          variant="page"
          icon={ClipboardList}
          title={status === "all" ? t("empty") : t("emptyFiltered")}
          description={
            status === "all" ? t("emptyDesc") : t("emptyFilteredDesc")
          }
        >
          {status === "all" ? (
            <Button asChild>
              <Link href="/create">{t("postJob")}</Link>
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setStatus("all")}>
              {next("showAll")}
            </Button>
          )}
        </CenteredEmptyState>
      ) : view === "list" ? (
        // Rows edge to edge on a phone (RowList); the tiles below stay tiles.
        <RowList className="space-y-2">
          {jobs.map((job) => (
            <RequestCompactRow key={job.id} job={job} />
          ))}
        </RowList>
      ) : view === "map" ? (
        <RequestsMap jobs={jobs} />
      ) : view === "cards" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <RequestTile key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <RowList className="space-y-2 sm:space-y-3">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </RowList>
      )}
    </div>
  );
}

/** Not yet seen by anyone but its author: still to be finished. */
const isUnpublished = (job: Job) => job.status === "draft" || job.status === "scheduled";

function JobRow({ job }: { job: Job }) {
  const t = useTranslations("myJobs");

  // The card is a link to the request; its actions sit below it, outside the
  // link (draft_requests_spec.md §1, no_dead_ends_spec.md §2–3).
  return (
    <Card className="group gap-2 p-3 transition-colors hover:border-primary/40 sm:gap-6 sm:p-5">
      <Link href={`/listing/${job.id}`} className="block cursor-pointer">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={STATUS_TONE[displayStatus(job)]}>
                {t(`status.${displayStatus(job)}`)}
              </Badge>
              <ListingReference reference={job.reference} />
              <UrgencyBadge job={job} />
              {awaitsChoice(job) && (
                <Badge className="tone-warning">{t("awaitsChoice")}</Badge>
              )}
              {/* The link under the row says the same on a phone (L1). */}
              <span className="hidden sm:contents">
                <UnreadBadge count={job.unreadMessages} />
              </span>
            </div>
            <div className="mt-1.5 sm:mt-2">
              <RequestSummary
                job={job}
                titleClassName="text-sm font-semibold text-foreground group-hover:text-primary sm:text-lg"
              />
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-mono text-base font-semibold sm:text-lg">
              {formatCurrency(job.budgetCents)}
            </p>
            <p className="mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
              <HandCoins className="h-3.5 w-3.5" />
              {t("offers", { count: job.offersCount })}
            </p>
          </div>
        </div>

        <RowDate job={job} />
      </Link>

      {/* Outside the row's link, so it can lead to the conversations (U10). */}
      <UnreadMessagesLink jobId={job.id} count={job.unreadMessages} />

      {isUnpublished(job) ? (
        <DraftActions job={job} className="mt-1 sm:mt-3" />
      ) : (
        <RequestActions job={job} className="mt-1 sm:mt-3" />
      )}
    </Card>
  );
}

/**
 * The date that matters for where the request is: when a draft was last
 * saved, when a scheduled one goes live, when a live one really went live —
 * not when it was first written (draft_requests_spec.md §5). « Publiée le »
 * only from `publishedAt`: a request that never went live — expired by the
 * scheduler, cancelled while scheduled — says when it was written instead.
 */
function RowDate({ job }: { job: Job }) {
  const t = useTranslations("myJobs");
  const format = useFormatter();
  const day = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });
  const datesPassed = job.status === "draft" && new Date(job.pickupUntil) < new Date();

  const label =
    job.status === "draft"
      ? t("savedOn", { date: day(job.updatedAt ?? job.createdAt) })
      : job.status === "scheduled" && job.scheduledPublishAt
        ? t("scheduledFor", {
            date: format.dateTime(new Date(job.scheduledPublishAt), {
              dateStyle: "medium",
              timeStyle: "short",
            }),
          })
        : job.publishedAt
          ? t("posted", { date: day(job.publishedAt) })
          : t("created", { date: day(job.createdAt) });

  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:mt-3 sm:border-t sm:border-border sm:pt-3">
      <span>{label}</span>
      {datesPassed && (
        // Amber on the icon only: amber text on the card is under 4.5:1.
        <span className="flex items-center gap-1 font-medium text-foreground">
          <TriangleAlert className="h-3.5 w-3.5 text-warning" aria-hidden />
          {t("draft.datesPassed")}
        </span>
      )}
    </p>
  );
}
