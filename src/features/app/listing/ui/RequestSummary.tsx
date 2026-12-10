"use client";

import type { ReactNode } from "react";
import { CalendarClock, MapPin, Package, ShieldCheck } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { Job } from "../types";
import { useEndpointText } from "../hooks/useEndpointText";
import { useTimingNotes } from "../hooks/useTimingNotes";
import { AvailabilityLine } from "./AvailabilityLine";

type SummaryJob = Pick<
  Job,
  | "title"
  | "pickupCity"
  | "dropoffCity"
  | "pickupFrom"
  | "pickupUntil"
  | "dropoffFrom"
  | "dropoffUntil"
  | "isFlexible"
  | "dropoffIsFlexible"
  | "pickupWindows"
  | "pickupDays"
  | "pickupPeriods"
  | "dropoffDays"
  | "dropoffPeriods"
  | "pickupTimeFrom"
  | "pickupTimeTo"
  | "dropoffTimeFrom"
  | "dropoffTimeTo"
  | "packagingLevel"
  | "needsProtection"
  | "needsPackaging"
  | "isFragile"
  | "needsHelp"
  | "weightKg"
  | "quantity"
  | "jobKind"
  | "movingSurfaceM2"
  | "movingVolumeM3"
  | "pickupCountry"
  | "dropoffCountry"
>;

interface RequestSummaryProps {
  job: SummaryJob;
  /** Sizes the title for its surface; the rest of the summary does not change. */
  titleClassName?: string;
  /** The title's level in the page around it; a card under an `h2` keeps `h3`. */
  titleAs?: "h2" | "h3";
}

const WINDOW_FORMAT = {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;

/**
 * A request as its requester needs to read it back: what, from where to where,
 * when, and how it is protected (request_summary_spec.md §2).
 *
 * Shared by the `/home` card and the `/listings/me` rows so the two cannot
 * drift apart. Cities only, never street addresses: this is a summary, and the
 * full addresses are one tap away on the job page.
 */
export function RequestSummary({
  job,
  titleClassName,
  titleAs: Title = "h3",
}: RequestSummaryProps) {
  const t = useTranslations("myJobs.summary");
  const tDetail = useTranslations("myJobs.detail");
  const format = useFormatter();
  const text = useEndpointText();
  const timing = useTimingNotes(job);

  const range = (from: string, until: string) =>
    format.dateTimeRange(new Date(from), new Date(until), WINDOW_FORMAT);

  // How the item is prepared, then what the carrier is asked to do with it
  // (cargo_packaging_services_spec.md §1), in the job page's own words. With
  // neither said it reads "not stated", never "unprotected": the schema's
  // rule for `packaging_level`. Since 2.76.0 the form asks it as a fifth
  // answer, « Ni protection ni emballage », and the summary says it in those
  // words (client_feedback_2026_10_31_spec.md §5).
  const stated = [
    job.packagingLevel ? tDetail(`packaging.${job.packagingLevel}`) : null,
    job.needsProtection ? tDetail("needsProtection") : null,
    job.needsPackaging ? tDetail("needsPackaging") : null,
  ].filter(Boolean);
  const protection = [
    ...(stated.length > 0 ? stated : [t("protectionNone")]),
    job.isFragile ? t("fragile") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // A move reads as one: its size, not a weight nobody weighed (spec §2.4).
  const load = (
    job.jobKind === "moving"
      ? [tDetail("moving"), text.moveSize(job.movingSurfaceM2, job.movingVolumeM3)]
      : [
          t("weight", { weight: job.weightKg }),
          job.quantity > 1 ? t("quantity", { count: job.quantity }) : null,
          job.needsHelp ? t("needsHelp") : null,
        ]
  )
    .filter(Boolean)
    .join(" · ");

  const place = (city: string, code?: string) => {
    const country = text.country(code);
    return country ? `${city} (${country})` : city;
  };

  return (
    <div className="space-y-2 sm:space-y-3">
      {/* Title and route on one line, as the client asked; wraps only when the
          width runs out. */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Title
          className={cn(
            "min-w-0 font-medium wrap-break-word line-clamp-1 sm:line-clamp-none",
            titleClassName
          )}
        >
          {job.title}
        </Title>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
          <MapPin className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden />
          <span className="wrap-break-word">
            {place(job.pickupCity, job.pickupCountry)} →{" "}
            {place(job.dropoffCity, job.dropoffCountry)}
          </span>
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-2 sm:gap-x-6 sm:gap-y-2 sm:text-sm">
        <SummaryItem icon={CalendarClock} label={t("pickup")}>
          {range(timing.pickup.from, timing.pickup.until)}
          <AvailabilityLine
              days={job.pickupDays}
              periods={job.pickupPeriods}
              hours={{ from: job.pickupTimeFrom, to: job.pickupTimeTo }}
            />
        </SummaryItem>
        <SummaryItem icon={CalendarClock} label={t("dropoff")}>
          {range(job.dropoffFrom, job.dropoffUntil)}
          <AvailabilityLine
              days={job.dropoffDays}
              periods={job.dropoffPeriods}
              hours={{ from: job.dropoffTimeFrom, to: job.dropoffTimeTo }}
            />
        </SummaryItem>
        {/* On a phone a row keeps the towns and the dates; how it is packed
            and what it weighs are one tap away (mobile_density_spec.md, L1). */}
        <SummaryItem icon={ShieldCheck} label={t("protection")} className="hidden sm:flex">
          {protection}
        </SummaryItem>
        <SummaryItem icon={Package} label={t("load")} className="hidden sm:flex">
          {load}
        </SummaryItem>
      </dl>

      {/* Several precise days are a fact about the dates: said at every width. */}
      {timing.dates && (
        <p className="text-xs text-muted-foreground">
          {t("pickupDates", { dates: timing.dates })}
        </p>
      )}
      {timing.flexible && (
        <p className="hidden text-xs text-muted-foreground sm:block">
          {t(
            timing.flexible === "both"
              ? "flexible"
              : timing.flexible === "pickup"
                ? "flexiblePickup"
                : "flexibleDropoff"
          )}
        </p>
      )}
    </div>
  );
}

function SummaryItem({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-2", className)}>
      <Icon
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground sm:h-4 sm:w-4"
        aria-hidden
      />
      {/* Label and value share the line on a phone; stacked from `sm`. */}
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 sm:block">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="wrap-break-word">{children}</dd>
      </div>
    </div>
  );
}
