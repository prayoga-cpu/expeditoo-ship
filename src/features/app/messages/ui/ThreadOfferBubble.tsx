"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CheckCheck, Truck } from "lucide-react";
import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { BubbleAvatar } from "./BubbleAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/currency";
import { parseDayString } from "@/lib/availability-window";
import type { ThreadOfferView } from "../types";
import { useThreadOffer } from "../hooks/useThreadOffer";
import { AcceptPaymentDialog } from "@/features/app/offers/ui/AcceptPaymentDialog";
import { useAcceptReturn } from "@/features/app/offers/hooks/useAcceptReturn";
import { useVehicleLabel } from "@/features/app/carrier/hooks/useVehicleLabel";
import { CounterResponse } from "@/features/app/carrier/ui/CounterResponse";

/**
 * What the card actually shows.
 *
 * On the job lane the bid is the truth - an operator awarding at /admin/awards
 * flips the winner's card to accepted and every rival's to rejected for free,
 * with no message rewrite and no realtime event. On the standalone lane the
 * thread offer's own status is all there is.
 */
type Shown = "pending" | "accepted" | "declined" | "withdrawn" | "rejected" | "expired";

const shownStatus = (offer: ThreadOfferView): Shown =>
  offer.offer ? offer.offer.status : offer.status;

const BADGE: Record<Shown, string> = {
  pending: "bg-muted text-muted-foreground border-border",
  accepted: "tone-success",
  declined: "tone-danger",
  rejected: "tone-danger",
  expired: "tone-danger",
  withdrawn: "bg-muted text-muted-foreground border-border",
};

interface ThreadOfferBubbleProps {
  conversationId: string;
  offer: ThreadOfferView;
  isOwn: boolean;
  timestamp: string;
  avatar?: string;
  /** The sender's name, for the avatar's initial. */
  name?: string;
  /** Their two letters, when known apart from `name`. */
  initials?: string;
  readByOther?: boolean;
  /** Whether this viewer is who awards the underlying job. */
  viewerCanAward: boolean;
  /**
   * Whether this viewer may answer a bid with a counter-price on the job page
   * (`contextFor`). Decides what a card they declined offers next (§13).
   */
  canCounter?: boolean;
  /** Opens the thread's own offer dialog. */
  onRepropose?: () => void;
  /**
   * Whether a refused standalone offer may show « Proposer un autre prix »:
   * the composer would let this viewer send one, and this is their latest card.
   */
  canRepropose?: boolean;
  /**
   * The job's budget, when the thread is about one — shown beside the price
   * so both sides read the two figures together (§B6).
   */
  budgetCents?: number | null;
}

/**
 * The offered price against the job's budget, as a signed whole percentage:
 * -15 for 85 € on a 100 € budget. Null when there is no budget to compare.
 */
export function priceGap(
  priceCents: number,
  budgetCents: number | null | undefined
): number | null {
  if (!budgetCents || budgetCents <= 0) return null;
  return Math.round(((priceCents - budgetCents) / budgetCents) * 100);
}

/**
 * An offer in the thread.
 *
 * Keeps `ChatBubble`'s rhythm exactly - same gap, same side, same avatar, same
 * timestamp and read ticks - but renders a bordered card. An own-side card
 * takes `border-primary/40` rather than inverting to `bg-primary`, which would
 * make the price unreadable, and every colour comes from the theme token map
 * so light and dark are one definition.
 */
export function ThreadOfferBubble({
  conversationId,
  offer,
  isOwn,
  timestamp,
  avatar,
  name,
  initials,
  readByOther,
  viewerCanAward,
  canCounter = false,
  onRepropose,
  canRepropose = false,
  budgetCents,
}: ThreadOfferBubbleProps) {
  const t = useTranslations("messages.offer");
  const tSlots = useTranslations("listing.bid.slots");
  const locale = useLocale();
  const dateLocale = locale === "fr" ? fr : enUS;
  const vehicleLabel = useVehicleLabel();
  const { accept, decline, withdraw } = useThreadOffer(conversationId);
  // Back from PayPal on this offer: its dialog opens again to finish the award
  // (payment_alternatives_spec.md §3).
  const { resume, clear } = useAcceptReturn();
  const mine = resume !== null && resume.offerId === offer.offer?.id;
  const [paying, setPaying] = useState(mine);

  const isJobLane = offer.offer !== null;
  // The one case where the bid and the thread offer disagree: the recipient
  // said no here, and the bid stays live for whoever awards the job. The
  // refusal wins on both sides. For the recipient, asking again would open a
  // payment dialog for an offer this thread will refuse
  // (pay_at_accept_spec.md §3.4). For the sender, « En attente » under a price
  // the requester turned down was a dead end: nothing said so, and nothing
  // offered a way to another price (§13).
  const declinedHere =
    isJobLane &&
    offer.status === "declined" &&
    shownStatus(offer) === "pending";
  const status = declinedHere ? "declined" : shownStatus(offer);
  const isPending = status === "pending";
  // The recipient decides. On the job lane awarding also has to be theirs to
  // do, which mirrors acceptOffer's own owner/operator fork.
  const canRespond = isPending && !isOwn && (!isJobLane || viewerCanAward);
  // A bid sent from the job page can propose several slots. The bubble books
  // the earliest still ahead and shows only that one, so for those the requester
  // chooses on the job page rather than accepting blind here.
  const slotCount = offer.offer?.slots?.length ?? 1;
  const severalSlots = isJobLane && slotCount > 1;
  const busy = accept.isPending || decline.isPending || withdraw.isPending;
  // On the job lane the bid is the truth: after a counter-price was accepted or
  // the carrier revised, the card's frozen price would disagree with what the
  // accept dialog charges (2.101.0, B3).
  const shownPrice = offer.offer?.priceCents ?? offer.priceCents;
  // The bid is still live, so the negotiation on it still is (T10).
  const liveBid = offer.offer?.status === "pending" ? offer.offer : null;
  const counterCents = liveBid?.counterPriceCents ?? null;

  return (
    <div className={cn("flex gap-3 mb-4", isOwn && "flex-row-reverse")}>
      {!isOwn && <BubbleAvatar name={name} initials={initials} src={avatar} />}

      <div
        className={cn(
          "flex flex-col max-w-[19rem] sm:max-w-sm",
          isOwn && "items-end"
        )}
      >
        <div
          className={cn(
            "w-full rounded-2xl border bg-card p-4 space-y-3",
            isOwn ? "border-primary/40 rounded-br-none" : "border-border rounded-bl-none"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
              {t("card.title")}
            </span>
            <Badge variant="outline" className={BADGE[status]}>
              {t(`card.status.${status}`)}
            </Badge>
          </div>

          <p
            className={cn(
              "font-mono text-lg font-semibold tabular-nums text-foreground",
              status === "withdrawn" && "line-through text-muted-foreground"
            )}
          >
            {formatCurrency(shownPrice)}
          </p>
          <BudgetComparison
            priceCents={shownPrice}
            budgetCents={budgetCents}
          />
          {/* A price that moved since the card was sent — a counter-price
              taken or a revised bid — says where it started, so the change
              reads in the thread and not only on the job page (B4). */}
          {isJobLane && shownPrice !== offer.priceCents && (
            <p className="-mt-2 text-xs text-muted-foreground">
              {t("card.initialPrice", { price: formatCurrency(offer.priceCents) })}
            </p>
          )}

          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("card.pickup")}</dt>
              <dd className="text-right text-foreground">
                {format(parseDayString(offer.pickupDay), "EEE d MMM", {
                  locale: dateLocale,
                })}{" "}
                — {tSlots(`slot.${offer.pickupSlot}`)}
              </dd>
            </div>
            {severalSlots && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("card.slots")}</dt>
                <dd className="text-right text-foreground">
                  {t("card.slotsProposed", { count: slotCount })}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("card.delivery")}</dt>
              <dd className="text-right text-foreground">
                {offer.deliveryLeadDays === 0
                  ? tSlots("leadSameDay")
                  : tSlots("leadDays", { count: offer.deliveryLeadDays })}
              </dd>
            </div>
          </dl>

          {offer.vehicle && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Truck className="h-3.5 w-3.5 shrink-0" />
              {vehicleLabel(offer.vehicle)}
            </p>
          )}

          {/* The row's own note, not the message text: when the sender wrote
              nothing the message carries a generated summary, and echoing it
              under the rows it summarises reads as a stutter. */}
          {offer.note && (
            <p className="text-sm text-foreground/90">{offer.note}</p>
          )}

          {/* The carrier answers the client's price where its notification
              sends them — here — rather than only on the job page (T10). */}
          {isOwn && liveBid && (
            <CounterResponse
              offer={{
                id: liveBid.id,
                priceCents: shownPrice,
                proposedAt: liveBid.proposedAt ?? null,
                counterPriceCents: counterCents,
                counterNote: liveBid.counterNote ?? null,
              }}
            />
          )}
          {!isOwn && counterCents !== null && (
            <p className="text-xs text-muted-foreground">
              {t("card.counterSent", { price: formatCurrency(counterCents) })}
            </p>
          )}

          {/* A standalone offer moves no money and creates no shipment. Saying
              so is the honest half of putting the button on every thread. */}
          {!isJobLane && status === "accepted" && (
            <p className="text-xs text-muted-foreground">{t("card.noPayment")}</p>
          )}

          {canRespond && (
            <div className="flex flex-wrap gap-2 pt-1">
              {severalSlots && offer.offer ? (
                <Button asChild size="sm" className="flex-1">
                  <Link href={`/listing/${offer.offer.listingId}`}>{t("card.chooseSlot")}</Link>
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={busy}
                  // On the job lane accepting awards a real bid and may take a
                  // payment, so it goes through the same dialog as the job page.
                  // A standalone offer moves no money and needs no step.
                  onClick={() =>
                    offer.offer
                      ? setPaying(true)
                      : accept.mutate({ threadOfferId: offer.id })
                  }
                >
                  {t("card.accept")}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                disabled={busy}
                onClick={() => decline.mutate(offer.id)}
              >
                {t("card.decline")}
              </Button>
              {/* The third answer sits with the other two (client, 1 Dec):
                  it used to appear only after a refusal, on a row of its own. */}
              {isJobLane && canCounter && offer.offer && (
                <Button asChild size="sm" variant="outline" className="flex-1">
                  <Link href={`/listing/${offer.offer.listingId}#offer-${offer.offer.id}`}>
                    {t("card.afterDecline.counter")}
                  </Link>
                </Button>
              )}
            </div>
          )}

          {isPending && !isOwn && isJobLane && !viewerCanAward && (
            <p className="text-xs text-muted-foreground">
              {t("card.operatorDecides")}
            </p>
          )}

          {/* « En attente » of whom: said once, on the sender's own card — the
              reader should never wonder whether an operator has to « validate »
              a quote (client feedback 2026-11-12). */}
          {isPending && isOwn && (
            <p className="text-xs text-muted-foreground">
              {isJobLane ? t("card.awaitingRequester") : t("card.awaitingOther")}
            </p>
          )}

          {isPending && isOwn && (
            <Button
              size="sm"
              variant="ghost"
              className="w-full text-muted-foreground"
              disabled={busy}
              onClick={() => withdraw.mutate(offer.id)}
            >
              {t("card.withdraw")}
            </Button>
          )}

          {status === "declined" && (
            <AfterDecline
              isOwn={isOwn}
              // Set only while the refused bid is still live on the job.
              liveBid={declinedHere ? offer.offer : null}
              canCounter={canCounter}
              canRepropose={canRepropose && onRepropose !== undefined}
              busy={busy}
              onWithdrawAndRepropose={() =>
                withdraw
                  .mutateAsync(offer.id)
                  .then(() => onRepropose?.())
                  // Already reported by the mutation's own onError.
                  .catch(() => {})
              }
              onRepropose={() => onRepropose?.()}
            />
          )}

          {offer.offer && (
            <AcceptPaymentDialog
              offerId={offer.offer.id}
              open={paying}
              onOpenChange={(open) => {
                setPaying(open);
                if (!open && mine) clear();
              }}
              resume={mine ? resume : undefined}
              onConfirm={(paymentIntentId) =>
                accept.mutateAsync({ threadOfferId: offer.id, paymentIntentId })
              }
            />
          )}

          {offer.offer && (
            <Link
              href={`/listing/${offer.offer.listingId}`}
              className="block text-xs underline underline-offset-2 text-muted-foreground"
            >
              {t("card.viewJob")}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1 mt-1">
          <span className="text-xs text-muted-foreground">{timestamp}</span>
          {isOwn && (
            <span className="text-muted-foreground">
              {readByOther ? (
                <CheckCheck className="w-3.5 h-3.5 text-info-ink" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface AfterDeclineProps {
  isOwn: boolean;
  /** The bid behind a card refused on the job lane, while it is still live. */
  liveBid: { id: string; listingId: string } | null;
  canCounter: boolean;
  canRepropose: boolean;
  busy: boolean;
  onWithdrawAndRepropose: () => void;
  onRepropose: () => void;
}

/**
 * What a refusal leads to, on each side of it (thread_offer_spec.md §13).
 *
 * A refused card used to end on its badge. The recipient is sent to the one
 * place a counter-price exists - the job page - when they may send one, and is
 * otherwise told the next move is the other side's. The sender is told the
 * price was refused and given the way to another: take the bid back, which
 * frees their one slot on the job, then the same offer dialog as ever.
 */
function AfterDecline({
  isOwn,
  liveBid,
  canCounter,
  canRepropose,
  busy,
  onWithdrawAndRepropose,
  onRepropose,
}: AfterDeclineProps) {
  const t = useTranslations("messages.offer.card.afterDecline");
  // Taking the bid back also drops any counter-price on it, and neither comes
  // back: asked once before it happens (B3).
  const [confirming, setConfirming] = useState(false);

  if (!isOwn) {
    const counter = liveBid !== null && canCounter;
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">
          {counter
            ? t("youCanCounter")
            : liveBid
              ? t("youCarrierNext")
              : t("youOtherNext")}
        </p>
        {counter && liveBid && (
          <Button asChild size="sm" variant="outline" className="w-full">
            <Link href={`/listing/${liveBid.listingId}#offer-${liveBid.id}`}>
              {t("counter")}
            </Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {liveBid ? t("refusedBidLive") : t("refused")}
      </p>
      {liveBid && confirming ? (
        <div className="space-y-2" role="group" aria-label={t("withdrawAndRepropose")}>
          <p className="text-xs">{t("confirmWithdraw")}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {t("keepOffer")}
            </Button>
            <Button
              size="sm"
              className="flex-1"
              disabled={busy}
              onClick={onWithdrawAndRepropose}
            >
              {t("confirmWithdrawAction")}
            </Button>
          </div>
        </div>
      ) : liveBid ? (
        <Button
          size="sm"
          className="w-full"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          {t("withdrawAndRepropose")}
        </Button>
      ) : (
        canRepropose && (
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={onRepropose}
          >
            {t("repropose")}
          </Button>
        )
      )}
    </div>
  );
}

/**
 * « Budget du demandeur : 100 € · 15 % en dessous » under the offered price.
 * The client asked to see « l'autre prix » in the thread (client feedback
 * 2026-10-21, §B6): until now the card showed the driver's figure alone, and
 * the requester had to leave the conversation to remember what they had asked.
 */
function BudgetComparison({
  priceCents,
  budgetCents,
}: {
  priceCents: number;
  budgetCents?: number | null;
}) {
  const t = useTranslations("messages.offer.card");
  const gap = priceGap(priceCents, budgetCents);
  if (gap === null || !budgetCents) return null;

  return (
    <p className="-mt-2 text-xs text-muted-foreground">
      {t("budget", { amount: formatCurrency(budgetCents) })}
      {" · "}
      <span
        className={cn(
          gap < 0 && "text-success",
          gap > 0 && "text-warning"
        )}
      >
        {gap === 0
          ? t("gapEqual")
          : gap < 0
            ? t("gapBelow", { percent: Math.abs(gap) })
            : t("gapAbove", { percent: gap })}
      </span>
    </p>
  );
}
