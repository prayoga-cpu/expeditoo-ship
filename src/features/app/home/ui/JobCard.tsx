"use client";

import { IllustrationImage } from "@/components/ui/illustration-image";
import type { IllustrationKind } from "@/lib/illustrations";
import { useState } from "react";
import Link from "next/link";
import { format, isSameDay } from "date-fns";
import type { Locale } from "date-fns";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  HandCoins,
  MapPin,
  Package,
  Weight,
  Truck,
} from "lucide-react";
import { useTranslations, useLocale } from "next-intl";
import { enUS, fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UrgencyBadge } from "@/features/app/listing/ui/UrgencyBadge";
import { OFFER_ANCHOR } from "@/features/app/listing/offer-anchor";
import { useEndpointText } from "@/features/app/listing/hooks/useEndpointText";
import { Card } from "@/components/ui/card";
import { isImmediate, isUrgent } from "@/lib/urgency";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { cargoSizeLabel } from "@/lib/cargo-size";
import { nearestReferenceCity } from "@/lib/french-cities";
import type { BoardJob } from "../types";

interface JobCardProps {
  job: BoardJob;
  /** True while the matching map pin is hovered, so the pair reads as one. */
  isHighlighted?: boolean;
  /**
   * Draw « Faire une offre » under the card. The board sets it for a job the
   * viewer can bid on (not their own, not one they already bid on); anywhere
   * else a card is only a way into the job, as before.
   */
  offerAction?: boolean;
}

const euros = (cents: number) => formatCurrency(cents, { fractionDigits: 0 });

/** Hours left to bid, or null once the window has closed. */
function hoursLeft(expiresAt: string): number | null {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return ms <= 0 ? null : Math.floor(ms / (60 * 60 * 1000));
}

/**
 * The photo to lead with: the lowest `order`, which is the position the
 * requester uploaded it at.
 *
 * `photosInOrder` in `listings.dal.ts` already sorts the relation, so this is
 * belt and braces. It is worth the line because the failure it guards is
 * silent — the card would simply show a different photo of the same job on
 * every load, and nothing would report it.
 */
function leadPhotoUrl(photos: BoardJob["photos"]): string | undefined {
  if (!photos?.length) return undefined;
  return photos.reduce((lead, p) => (p.order < lead.order ? p : lead)).url;
}

/**
 * The job's lead photo, or a placeholder standing in its place.
 *
 * The slot is drawn either way, so a board mixing jobs that have a photo with
 * jobs that do not keeps one left edge rather than two.
 *
 * A photo that fails to load falls back to the same placeholder, which is not
 * mere defensiveness: a job escalated from Expedion carries the quote's
 * `photoUrls`, and a photo uploaded since the R2 move is an
 * `/api/expedion/files/<id>` URL that only the quote's owner or an admin may
 * read (`src/app/api/expedion/files/[id]/route.ts`). A driver's browser gets a
 * 404 for those, and this is what keeps a broken-image icon off the card.
 */
function JobThumbnail({
  url,
  title,
  illustration,
  compact = false,
}: {
  url?: string;
  title: string;
  illustration?: IllustrationKind | null;
  /** Fill the parent's box instead of drawing its own (the list row). */
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={
        compact
          ? "h-full w-full"
          : "h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:h-20 sm:w-20"
      }
    >
      {url && !failed ? (
        <img
          src={url}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : illustration ? (
        <IllustrationImage kind={illustration} compact className="h-full w-full" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          <Package className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/**
 * One transport job on the board.
 *
 * A driver scanning the board decides on four things - where, how heavy, when,
 * and what it pays - so those lead, and the description does not appear at all.
 * The photo comes before all of them: it is what tells a driver at a glance
 * whether "Chaise" is a dining chair or an armchair, and the answer decides
 * whether the rest is worth reading.
 */
export function JobCard({
  job,
  isHighlighted = false,
  offerAction = false,
}: JobCardProps) {
  const t = useTranslations("jobBoard.card");
  const locale = useLocale();
  const dateLocale = locale === "fr" ? fr : enUS;

  const remaining = hoursLeft(job.expiresAt);
  const closingSoon = remaining !== null && remaining < 6;

  const size = cargoSizeLabel(job);
  const text = useEndpointText();
  const isMoving = job.jobKind === "moving";
  const now = new Date();
  // Whether the footer has anything of its own to show beside the button.
  const hasBadges =
    job.hasBid ||
    isImmediate(job, now) ||
    isUrgent(job, now) ||
    Boolean(size) ||
    isMoving ||
    closingSoon ||
    job.isFragile ||
    job.needsHelp ||
    job.needsProtection ||
    job.needsPackaging;
  const pickupWindow = describeWindow(
    job.pickupFrom,
    job.pickupUntil,
    dateLocale,
    t
  );

  return (
    <Card
      // On a phone's row the pin's job keeps its colour as a bar (RowList).
      data-accent={isHighlighted || undefined}
      className={cn(
        "group p-3 transition-colors duration-200 sm:p-4",
        "hover:border-primary/40 focus-within:border-primary",
        isHighlighted && "border-primary"
      )}
    >
      {/*
        The link wraps the card's content, not the card: « Faire une offre »
        below is a second link, and a link inside a link is invalid and eats
        the inner click. Nothing on a card used to say a driver could bid —
        the whole card was one link and « Immédiat » was the only coloured
        thing on it, so a tester took it for the button (client feedback
        2026-11-16).
      */}
      <Link href={`/listing/${job.id}`} className="block">
        <div className="flex items-start gap-2.5 sm:gap-4">
          <JobThumbnail
            url={leadPhotoUrl(job.photos)}
            title={job.title}
            illustration={job.illustration}
          />

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold sm:text-base">{job.title}</h3>

            {/*
              Both ends, each on its own line and placed against a city the
              driver knows. A commune name alone is unreadable: France has
              ~35,000 of them and "Riom" only means something as "12 km from
              Clermont-Ferrand".
            */}
            <div className="mt-1 space-y-0.5 sm:mt-2 sm:space-y-1.5">
              <Endpoint
                city={job.pickupCity}
                country={text.country(job.pickupCountry)}
                postalCode={job.pickupPostalCode}
                lat={job.pickupLat}
                lng={job.pickupLng}
                icon={<CircleDot className="h-3.5 w-3.5" />}
              />
              <Endpoint
                city={job.dropoffCity}
                country={text.country(job.dropoffCountry)}
                postalCode={job.dropoffPostalCode}
                lat={job.dropoffLat}
                lng={job.dropoffLng}
                icon={<MapPin className="h-3.5 w-3.5" />}
              />
            </div>

            <dl className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:mt-2.5 sm:gap-x-4 sm:gap-y-1.5 sm:text-sm">
              <div className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                <dd>{pickupWindow}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Weight className="h-3.5 w-3.5 shrink-0" />
                {/* A move is sized by its home; its weight is only derived. */}
                <dd className="font-mono">
                  {isMoving
                    ? text.moveSize(job.movingSurfaceM2, job.movingVolumeM3)
                    : `${job.weightKg} kg`}
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <HandCoins className="h-3.5 w-3.5 shrink-0" />
                <dd className="font-mono">
                  {job.offersCount === 1
                    ? t("offersOne", { count: job.offersCount })
                    : t("offers", { count: job.offersCount })}
                </dd>
              </div>
            </dl>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-mono text-base font-semibold tabular-nums sm:text-lg">
              {euros(job.budgetCents)}
            </p>
            <p className="text-muted-foreground text-xs">
              {job.isFixedPrice ? t("fixedPrice") : t("budget")}
            </p>
          </div>
        </div>
      </Link>

      {/*
        One footer row on every width that has room (client feedback
        2026-11-17): the badges lead on the left — the size right beside
        « Immédiat », since the two are read together — and « Faire une offre »
        sits hard right on the same line. When the row is too tight (a phone, or
        a long run of badges) the button drops to its own full-width line
        instead of overlapping.

        The badges are a second link to the job, not a second tab stop: the
        first link already names it, and a pointer user may tap anywhere along
        the row.
      */}
      {(hasBadges || offerAction) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 sm:mt-3 sm:gap-y-2.5">
          <Link
            href={`/listing/${job.id}`}
            tabIndex={-1}
            aria-hidden="true"
            className="flex min-w-0 flex-auto flex-wrap items-center gap-2"
          >
            {job.hasBid && (
              <Badge className="tone-success">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {t("youBid")}
              </Badge>
            )}
            {/* The pickup is close (§B5). Distinct from the badge after it,
                which is about the bidding closing, not the transport. */}
            <UrgencyBadge job={job} />
            {size && (
              <Badge
                variant="outline"
                title={t("sizeTitle", { size: size.toUpperCase() })}
                className="ml-0.5 font-mono"
              >
                {size.toUpperCase()}
              </Badge>
            )}
            {isMoving && (
              <Badge variant="outline" className="border-primary/40 text-primary">
                <Truck className="mr-1 h-3 w-3" />
                {t("moving")}
              </Badge>
            )}
            {closingSoon && (
              <Badge className="tone-warning">
                <AlertTriangle className="mr-1 h-3 w-3" />
                {t("urgent")}
              </Badge>
            )}
            {job.isFragile && <Badge variant="outline">{t("fragile")}</Badge>}
            {job.needsHelp && <Badge variant="outline">{t("needsHelp")}</Badge>}
            {job.needsProtection && (
              <Badge variant="outline">{t("needsProtection")}</Badge>
            )}
            {job.needsPackaging && (
              <Badge variant="outline">{t("needsPackaging")}</Badge>
            )}
          </Link>

          {offerAction && (
            <Button asChild size="sm" className="w-full sm:ml-auto sm:w-auto">
              <Link href={`/listing/${job.id}#${OFFER_ANCHOR}`}>
                <HandCoins className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {t("makeOffer")}
              </Link>
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

/**
 * The same job as one compact line, for the board's « Liste » view (ticket
 * #FRXVXN6L, « jobs as list or cards »): what a driver decides on, no more —
 * title, the two towns, the day, the price. Everything else is one tap away on
 * the job page, so a phone shows seven or eight jobs where a card shows two.
 */
export function JobRow({ job, isHighlighted = false }: Pick<JobCardProps, "job" | "isHighlighted">) {
  const t = useTranslations("jobBoard.card");
  const locale = useLocale();
  const dateLocale = locale === "fr" ? fr : enUS;
  const pickupWindow = describeWindow(job.pickupFrom, job.pickupUntil, dateLocale, t);

  return (
    <Link
      href={`/listing/${job.id}`}
      data-accent={isHighlighted || undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2 transition-colors",
        "hover:border-primary/40 focus-visible:border-primary",
        isHighlighted && "border-primary"
      )}
    >
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted">
        <JobThumbnail
          url={leadPhotoUrl(job.photos)}
          title={job.title}
          illustration={job.illustration}
          compact
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{job.title}</p>
        <p className="text-muted-foreground truncate text-xs">
          {job.pickupCity} → {job.dropoffCity}
        </p>
        <p className="text-muted-foreground truncate text-xs">
          {pickupWindow}
          {job.hasBid && (
            <span className="text-foreground font-medium"> · {t("youBid")}</span>
          )}
        </p>
      </div>
      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums">
        {euros(job.budgetCents)}
      </p>
    </Link>
  );
}

/**
 * "Entre le 26 août et le 9 sept.", or "Le 2 sept." when the job can only
 * happen on one day.
 *
 * The board used to print `pickupFrom` alone, which said "2 Sep" for a job
 * collectable across a fortnight — the precise-looking half of a vague answer.
 */
function describeWindow(
  from: string,
  until: string,
  dateLocale: Locale,
  t: ReturnType<typeof useTranslations<"jobBoard.card">>
): string {
  const start = new Date(from);
  const end = new Date(until);
  const day = (date: Date) => format(date, "d MMM", { locale: dateLocale });

  return isSameDay(start, end)
    ? t("dateOne", { date: day(start) })
    : t("dateRange", { from: day(start), to: day(end) });
}

/**
 * One end of the job: the commune with its postcode, and the well-known city
 * it sits near. The second line is dropped when the commune *is* the landmark,
 * or when nothing well-known is close enough to help.
 */
function Endpoint({
  city,
  country,
  postalCode,
  lat,
  lng,
  icon,
}: {
  city: string;
  /** The country's name when it is not France (spec §6.4). */
  country: string | null;
  postalCode: string;
  // Null when the requester typed the address by hand with no map pin.
  lat: number | null;
  lng: number | null;
  icon: React.ReactNode;
}) {
  const t = useTranslations("jobBoard.card");
  const bearing =
    lat !== null && lng !== null ? nearestReferenceCity({ lat, lng }, city) : null;

  return (
    <div className="flex items-start gap-1.5 text-sm">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="truncate font-medium">
          {city}
          {country && `, ${country}`}
          {postalCode && (
            <>
              {" "}
              <span className="text-muted-foreground font-mono text-xs">
                ({postalCode})
              </span>
            </>
          )}
        </p>
        {bearing && (
          <p className="text-muted-foreground hidden truncate text-xs sm:block">
            {t("nearCity", { km: bearing.km, city: bearing.city })}
          </p>
        )}
      </div>
    </div>
  );
}
