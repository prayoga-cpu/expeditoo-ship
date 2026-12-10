"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { Truck, Clock, Star, BadgeCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { addDays } from "@/lib/offer-slots";
import { parseDayString } from "@/lib/availability-window";
import { formatCurrency } from "@/lib/currency";
import { useFormatRating } from "@/lib/hooks/useFormatRating";
import { shortName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { initialsOf } from "@/features/app/messages/lib/initials";
import { useVehicleLabel } from "@/features/app/carrier/hooks/useVehicleLabel";
import type { Offer, OfferSlot } from "../types";
import { OfferNegotiation } from "./OfferNegotiation";

interface OfferCardProps {
  offer: Offer;
  budgetCents: number;
  /** Only the job's owner, or an operator on an escalated job, may accept. */
  canAccept: boolean;
  isAccepting: boolean;
  isLowest: boolean;
  onAccept: (offerId: string, slotId?: string) => void;
  /** An operator on a direct request: « Proposer au client » (§B1). */
  canPropose?: boolean;
  /** The requester of a direct request: « Contre-proposition » (§B6). */
  canCounter?: boolean;
}

const euros = formatCurrency;

export function OfferCard({
  offer,
  budgetCents,
  canAccept,
  isAccepting,
  isLowest,
  onAccept,
  canPropose = false,
  canCounter = false,
}: OfferCardProps) {
  const t = useTranslations("listing.bid.offerCard");
  const tn = useTranslations("negotiation");
  const locale = useLocale();
  const dateLocale = locale === "fr" ? fr : enUS;
  const formatRating = useFormatRating();
  const vehicleLabel = useVehicleLabel();

  // A slot that has ENDED cannot be booked (`SLOT_IN_PAST`); one under way can,
  // from now (2.101.0, B5). Since a flexible
  // request takes offers until its window ends (client_feedback_2026_10_spec.md
  // §4), an offer can outlive its earliest slots, so the first one still ahead
  // is pre-selected and the passed ones are shown but not choosable.
  const isAhead = (slot: OfferSlot) => new Date(slot.endsAt) > new Date();
  const [slotId, setSlotId] = useState(
    (offer.slots.find(isAhead) ?? offer.slots[0])?.id ?? ""
  );
  const allPassed = offer.slots.length > 0 && !offer.slots.some(isAhead);

  // The budget is an expectation, not a cap, so bidding over it is normal and
  // is surfaced rather than treated as an error.
  const overBudget = offer.priceCents > budgetCents;
  const difference = offer.priceCents - budgetCents;

  const pending = offer.status === "pending";
  const choosable = canAccept && pending && offer.slots.length > 1;

  // What clicking accept would actually book. The schedule line has to follow
  // it, or the awarder reads one date and commits to another.
  const booked = offer.slots.find((s) => s.id === slotId) ?? offer.slots[0];

  // From the driver's own `day` string, never from the instant: the instant
  // renders in the *viewer's* timezone, so a 06:00 Paris pickup read from
  // London would name the same day only by luck, and from Réunion would not.
  const dayLabel = (day: string) =>
    format(parseDayString(day), "EEE d MMM", { locale: dateLocale });

  const slotLabel = (slot: OfferSlot) =>
    t("slotLine", { day: dayLabel(slot.day), period: t(`slot.${slot.slot}`) });

  // The chosen offer and Expeditop's pick stand out: a ring on a card, a bar
  // on a phone's row (RowList).
  const accent =
    offer.status === "accepted" || (offer.status === "pending" && !!offer.proposedAt);

  return (
    <Card
      id={`offer-${offer.id}`}
      data-accent={accent || undefined}
      className={cn(
        "scroll-mt-28 p-3 sm:p-5 transition-colors duration-200",
        offer.status === "accepted" && "border-success ring-1 ring-success/30",
        offer.status === "pending" &&
          offer.proposedAt &&
          "border-primary ring-1 ring-primary/30"
      )}
    >
      <div className="flex flex-col gap-2 sm:gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3 min-w-0">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={offer.carrier.image ?? undefined} alt="" />
            <AvatarFallback>
              {initialsOf(offer.carrier)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold truncate">
                {shortName(offer.carrier) || offer.carrier.name}
                {offer.carrier.alias && (
                  <span className="font-normal text-muted-foreground">
                    {" · "}@{offer.carrier.alias}
                  </span>
                )}
              </p>
              {offer.status === "accepted" && (
                <Badge className="tone-success">
                  <BadgeCheck className="mr-1 h-3 w-3" />
                  {t("selected")}
                </Badge>
              )}
              {isLowest && pending && (
                <Badge variant="secondary">{t("lowest")}</Badge>
              )}
              {pending && offer.proposedAt && (
                <Badge className="bg-primary/15 text-primary border-primary/30">
                  <BadgeCheck className="mr-1 h-3 w-3" />
                  {tn("proposedBadge")}
                </Badge>
              )}
            </div>

            {/* The rating opens the carrier's reviews (U9): a figure with no
                way to read what is behind it was all an offer gave. A phone
                has no hover, so « voir les avis » wears the link colour at
                rest — `info-ink`, as `UnreadMessages` does, because
                `primary` is 3.5:1 on a dark card; the padding makes a 32 px
                target and the negative margins keep the row where it was
                (MOBILE-UI.md). */}
            <Link
              href={`/carriers/${offer.carrier.id}`}
              className="-mt-0.5 -mb-1.5 inline-flex items-center gap-1 py-1.5 text-sm text-muted-foreground"
            >
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              <span className="font-mono">{formatRating(offer.carrier.rating)}</span>
              <span aria-hidden>·</span>
              <span className="font-medium text-info-ink underline-offset-4 hover:underline">
                {t("seeReviews")}
              </span>
            </Link>

            <dl className="mt-2 space-y-1 text-sm sm:mt-3 sm:space-y-1.5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Truck className="h-4 w-4 shrink-0" />
                <dd className="truncate">{vehicleLabel(offer.vehicle)}</dd>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" />
                <dd>
                  {booked
                    ? t("schedule", {
                        pickup: slotLabel(booked),
                        delivery: t("deliveryBy", {
                          day: dayLabel(
                            addDays(booked.day, offer.deliveryLeadDays)
                          ),
                        }),
                      })
                    : t("schedule", {
                        // No slot was proposed — this offer took the job's own
                        // window, so the stored instants are all there is.
                        pickup: format(
                          new Date(offer.estimatedPickup),
                          "d MMM, HH:mm",
                          { locale: dateLocale }
                        ),
                        delivery: format(
                          new Date(offer.estimatedDelivery),
                          "d MMM, HH:mm",
                          { locale: dateLocale }
                        ),
                      })}
                </dd>
              </div>
            </dl>

            {/* Several proposals and nobody here who can book one: the list is
                still worth reading — it is what the carrier committed to. */}
            {offer.slots.length > 1 && !choosable && (
              <div className="mt-3">
                <p className="text-sm font-medium">{t("proposedSlots")}</p>
                <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                  {offer.slots.map((slot) => (
                    <li key={slot.id}>{slotLabel(slot)}</li>
                  ))}
                </ul>
              </div>
            )}

            {choosable && (
              <div className="mt-2 space-y-2 sm:mt-3">
                <Label className="text-sm font-medium">{t("chooseSlot")}</Label>
                <RadioGroup
                  value={slotId}
                  onValueChange={setSlotId}
                  aria-label={t("chooseSlot")}
                >
                  {offer.slots.map((slot) => (
                    <div key={slot.id} className="flex items-center gap-2">
                      <RadioGroupItem
                        value={slot.id}
                        id={`slot-${slot.id}`}
                        disabled={isAccepting || !isAhead(slot)}
                      />
                      <Label
                        htmlFor={`slot-${slot.id}`}
                        className="text-sm font-normal"
                      >
                        {slotLabel(slot)}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            {offer.message && (
              <p className="mt-2 text-sm text-foreground/80 leading-relaxed sm:mt-3">
                {offer.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
          <div className="text-right">
            <p className="font-mono text-base font-semibold tabular-nums sm:text-xl">
              {euros(offer.priceCents)}
            </p>
            <p
              className={cn(
                "text-xs font-mono",
                overBudget ? "text-warning" : "text-success"
              )}
            >
              {overBudget ? "+" : ""}
              {t("vsBudget", { amount: euros(difference) })}
            </p>
          </div>

          {canAccept && pending && allPassed && (
            <p className="max-w-48 text-right text-xs text-muted-foreground">
              {t("slotsPassed")}
            </p>
          )}
          {canAccept && pending && (
            <Button
              onClick={() => onAccept(offer.id, slotId || undefined)}
              disabled={isAccepting || allPassed}
              className="shrink-0"
            >
              {isAccepting
                ? t("accepting")
                : offer.proposedAt
                  ? tn("payToConfirm")
                  : choosable
                    ? t("acceptSlot")
                    : t("accept")}
            </Button>
          )}
        </div>
      </div>

      {canAccept && pending && offer.proposedAt && (
        <p className="mt-3 text-sm text-primary">{tn("proposedForYou")}</p>
      )}
      {(canPropose || canCounter) && (
        <OfferNegotiation offer={offer} canPropose={canPropose} canCounter={canCounter} />
      )}
    </Card>
  );
}
