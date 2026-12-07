"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { CalendarClock, HandCoins, MapPin, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { isRefusal } from "@/lib/fetcher";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import Link from "next/link";
import {
  RequestViewSwitcher,
  useRequestView,
  type RequestView,
} from "@/features/app/listing/ui/RequestViews";
import { useMyOffers, useWithdrawOffer } from "../hooks/useCarrierOffers";
import { ListingReference } from "@/features/app/listing/ui/ListingReference";
import { CounterResponse } from "@/features/app/carrier/ui/CounterResponse";
import type { Offer, OfferListing, OfferStatus } from "@/features/app/listing/types";
import { DEFAULT_COUNTRY, countryName } from "@/lib/countries";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

const euros = formatCurrency;

/** A status picks a tone, never a colour (gotcha 26): a spent bid is neutral. */
const STATUS_TONE: Record<OfferStatus, string> = {
  pending: "tone-info",
  accepted: "tone-success",
  rejected: "tone-neutral",
  withdrawn: "tone-neutral",
  expired: "tone-warning",
};

/** « Mes offres » reads as cards or as one line each (ticket #NR2PI5T-). */
const OFFER_VIEWS: readonly RequestView[] = ["cards", "list"];

/**
 * Whether the job behind a bid can still be opened. A draft, a scheduled
 * request or a cancelled one is not shown to a carrier, so « Voir la mission »
 * would land on a dead page; there the board is the way on.
 */
const OPENABLE = new Set(["open", "awarded", "in_progress", "completed", "expired"]);
const canOpenJob = (offer: Offer) =>
  Boolean(offer.listing && OPENABLE.has(offer.listing.status));

/**
 * The carrier's own bids across every job.
 *
 * Hardcoded English until 2.75.0, and blank on a failed read; both went with
 * the dead-ends pass (no_dead_ends_spec.md §4, §6). A bid that is over —
 * expired with an edited request, rejected, withdrawn — points back at the
 * board, where the next one is.
 */
export function MyOffers() {
  const t = useTranslations("listing.bid.myOffers");
  const { data: offers, isLoading, isError, error, refetch } = useMyOffers();
  const { view, setView } = useRequestView("cards", {
    storageKey: "expeditoo.myOffers.view",
    allowed: OFFER_VIEWS,
  });

  if (isLoading) return <PageLoader />;

  // Not a carrier (yet, or any more): « try again » cannot help, the
  // application can (2.77.1).
  if (isError && isRefusal(error)) {
    return (
      <CenteredEmptyState
        icon={HandCoins}
        title={t("notCarrier")}
        description={t("notCarrierDesc")}
      >
        <Button asChild>
          <Link href="/carrier/application">{t("application")}</Link>
        </Button>
      </CenteredEmptyState>
    );
  }

  if (isError) {
    return (
      <LoadErrorState
        variant="page"
        onRetry={() => void refetch()}
        back={{ href: "/expedion", label: t("browse") }}
      />
    );
  }

  if (!offers || offers.length === 0) {
    return (
      <CenteredEmptyState icon={HandCoins} title={t("empty")} description={t("emptyDesc")}>
        <Button asChild>
          {/* The board lives at /expedion. /home is the driver dashboard. */}
          <Link href="/expedion">{t("browse")}</Link>
        </Button>
      </CenteredEmptyState>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-2 p-0 sm:space-y-3 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <div className="flex items-center gap-2">
          <RequestViewSwitcher view={view} onChange={setView} options={OFFER_VIEWS} />
          <Button asChild variant="outline" size="sm">
            <Link href="/expedion">{t("browse")}</Link>
          </Button>
        </div>
      </div>

      {/* Rows edge to edge on a phone, cards from `sm` (RowList). */}
      <RowList className="space-y-2 sm:space-y-3">
        {offers.map((offer) =>
          view === "list" ? (
            <OfferLine key={offer.id} offer={offer} />
          ) : (
            <OfferRow key={offer.id} offer={offer} />
          )
        )}
      </RowList>
    </div>
  );
}

const DAY = { day: "numeric", month: "short" } as const;

/** « Bruxelles (Belgique) » — the country only when it is not the home one. */
function town(city: string, country: string | undefined, locale: string) {
  if (!country || country === DEFAULT_COUNTRY) return city;
  return `${city} (${countryName(country, locale)})`;
}

/**
 * What the bid is *on*: the job's title, its number, its two towns and the
 * dates the requester asked for. The list showed a status, a price and the
 * driver's own slot, so three pending bids were three prices with nothing to
 * tell them apart (client feedback, 2.91.0 #24).
 */
function OfferJob({ listing }: { listing: OfferListing }) {
  const t = useTranslations("listing.bid.myOffers");
  const format = useFormatter();
  const locale = useLocale();
  const range = (from: string, until: string) =>
    format.dateTimeRange(new Date(from), new Date(until), DAY);

  return (
    <div className="space-y-1">
      <p className="line-clamp-1 text-sm font-semibold break-words sm:line-clamp-2">{listing.title}</p>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 break-words">
          {town(listing.pickupCity, listing.pickupCountry, locale)} →{" "}
          {town(listing.dropoffCity, listing.dropoffCountry, locale)}
        </span>
      </p>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0">
          {t("jobDates")} {t("jobPickup", { dates: range(listing.pickupFrom, listing.pickupUntil) })}
          {" · "}
          {t("jobDelivery", { dates: range(listing.dropoffFrom, listing.dropoffUntil) })}
        </span>
      </p>
    </div>
  );
}

function OfferRow({ offer }: { offer: Offer }) {
  const t = useTranslations("listing.bid.myOffers");
  const tCard = useTranslations("listing.bid.offerCard");
  const format = useFormatter();
  const withdraw = useWithdrawOffer();
  const pickup = format.dateTime(new Date(offer.estimatedPickup), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card className="gap-2 p-3 sm:gap-3 sm:p-4" data-testid="my-offer">
      {/* One emphasis per row (mobile_density_spec.md §3): status, reference
          and the price share the first line; the title is the only other bold
          text. Buttons sit under the slot, small, in a row — never stacked
          full-width, which is what made one bid fill a phone screen. */}
      <div className="min-w-0 space-y-1.5">
        <div className="flex items-center gap-x-2">
          <Badge className={STATUS_TONE[offer.status]}>{t(`status.${offer.status}`)}</Badge>
          {offer.listing && <ListingReference reference={offer.listing.reference} />}
          <span className="ml-auto font-mono text-base font-semibold tabular-nums">
            {euros(offer.priceCents)}
          </span>
        </div>
        {offer.listing ? (
          <OfferJob listing={offer.listing} />
        ) : (
          // The row outlived its job. The bid is still the driver's record,
          // so it stays — and says why it names nothing.
          <p className="text-xs text-muted-foreground">{t("jobUnavailable")}</p>
        )}
        {/* On a phone a bid keeps its towns and dates (ticket #TFR7X4RW); the
            driver's own slot comes back once it is the booked one. */}
        <p
          className={cn(
            "items-start gap-1.5 text-xs text-muted-foreground",
            offer.status === "accepted" ? "flex" : "hidden sm:flex"
          )}
        >
          <Truck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0">
            {t("yourSlot")} {t("slotPickup", { date: pickup })}
            {/* Only the earliest is shown above, so a driver who proposed
                several needs telling the others were kept — otherwise the
                list reads as if the form dropped them. */}
            {offer.slots.length > 1 &&
              ` · ${tCard("otherSlots", { count: offer.slots.length - 1 })}`}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {canOpenJob(offer) ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/listing/${offer.listingId}`}>{t("viewJob")}</Link>
          </Button>
        ) : (
          // An expired, rejected or withdrawn bid's job may be gone, back in
          // draft or awarded to someone else: the board is where to go on.
          <Button variant="outline" size="sm" asChild>
            <Link href="/expedion">{t("findAnother")}</Link>
          </Button>
        )}
        {offer.status === "pending" && (
          <Button
            variant="ghost"
            size="sm"
            disabled={withdraw.isPending}
            onClick={() => withdraw.mutate(offer.id)}
          >
            {t("withdraw")}
          </Button>
        )}
      </div>
      {/* The counter-offer is answered where the driver lands, not only on
          /carrier/trips (2.101.0, B1). Nothing renders without a counter or a
          recommendation. */}
      {offer.status === "pending" && <CounterResponse offer={offer} />}
    </Card>
  );
}

/**
 * The same bid on one line: status, job, towns, price. Opening it is the
 * whole interaction — withdrawing and answering a counter-offer live on the
 * card view and on the job page, so a list never hides a button that moves
 * money.
 */
function OfferLine({ offer }: { offer: Offer }) {
  const t = useTranslations("listing.bid.myOffers");
  const locale = useLocale();
  const listing = offer.listing;
  const href = canOpenJob(offer) ? `/listing/${offer.listingId}` : "/expedion";

  return (
    <Link
      href={href}
      data-testid="my-offer-line"
      className="flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2 transition-colors hover:border-primary/40"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-2">
          <Badge className={STATUS_TONE[offer.status]}>{t(`status.${offer.status}`)}</Badge>
          {listing && <ListingReference reference={listing.reference} />}
        </div>
        {listing ? (
          <>
            <p className="truncate text-sm font-semibold">{listing.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {town(listing.pickupCity, listing.pickupCountry, locale)} →{" "}
              {town(listing.dropoffCity, listing.dropoffCountry, locale)}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("jobUnavailable")}</p>
        )}
      </div>
      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
        {euros(offer.priceCents)}
      </span>
    </Link>
  );
}
