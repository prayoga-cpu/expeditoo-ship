"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  MessageCircle,
  Star,
  Camera,
  CalendarClock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LottieLoader } from "@/components/ui/lottie-loader";
import { formatCurrency } from "@/lib/currency";
import { CreateReviewModal } from "@/features/app/common/ui/CreateReviewModal";
import { useCanReview } from "@/features/app/common/hooks/useCanReview";
import { useTranslations } from "next-intl";
import { useDateLocale } from "@/lib/hooks/useDateLocale";
import { useShipmentPhotos } from "@/features/app/common/hooks/useShipmentPhotos";
import {
  useShipmentAttestations,
  type MilestoneAttestation,
} from "../hooks/useDeliveryDetail";
import { ShipmentPhotoGallery } from "@/features/app/common/ui/ShipmentPhotoGallery";
import { ShipmentIncidentsSection } from "@/features/app/incidents/ui";
import { StopTransportDialog } from "@/features/app/common/ui/StopTransportDialog";
import { ListingReference } from "@/features/app/listing/ui/ListingReference";
import { initialsOf } from "@/features/app/messages/lib/initials";
import { ShipmentActions } from "@/features/app/driver/ui/ShipmentActions";
import type { CancellationCategory } from "@/lib/cancellation-policy";
import { CounterpartPhone } from "./CounterpartPhone";
import { FavouriteToggle } from "@/features/app/favourites/ui/FavouriteToggle";
import { ShipmentStatusBadge } from "./ShipmentStatusBadge";
import { Timeline } from "./Timeline";
import type { DeliveryDetailView, OnSiteDetails } from "../types";

interface DeliveryDetailProps {
  delivery: DeliveryDetailView;
  onContact?: () => void;
  onCancel?: (input: {
    category: CancellationCategory;
    reason?: string;
  }) => Promise<unknown>;
  isCancelling?: boolean;
  isContacting?: boolean;
}

/** Full tracking view of one shipment, for any party to it. */
export function DeliveryDetail({
  delivery,
  onContact,
  onCancel,
  isCancelling = false,
  isContacting = false,
}: DeliveryDetailProps) {
  const t = useTranslations("deliveries");
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-0 pb-24 sm:p-6">
      <header className="flex items-start gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 rounded-full"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShipmentStatusBadge status={delivery.status} />
          </div>
          <h1 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-balance">
            {delivery.title}
          </h1>
          {delivery.reference !== null && (
            <ListingReference reference={delivery.reference} copyable />
          )}
          {delivery.priceCents !== undefined && (
            <p className="mt-1 font-mono text-lg text-muted-foreground">
              {t("details.agreedPrice")} {formatCurrency(delivery.priceCents)}
            </p>
          )}
        </div>

        {delivery.canCancel && onCancel && (
          <div className="w-full sm:w-auto sm:min-w-56">
            <StopTransportDialog
              side="requester"
              onConfirm={onCancel}
              isPending={isCancelling}
            />
          </div>
        )}
      </header>

      <RouteCard delivery={delivery} />

      {/* Where a carrier lands from « Mes trajets » and the home page. The
          controls used to exist only under /driver/shipments, which nothing in
          the carrier's own navigation linked to, so a paid run sat at PENDING
          with no way to start it. Live runs only: a finished one already shows
          its photos and timeline below. */}
      {isRunner(delivery) && (
        <ShipmentActions shipment={delivery} />
      )}

      <ClientAttestationCard delivery={delivery} />

      <ShipmentIncidentsSection
        shipmentId={delivery.id}
        canReport={
          delivery.status !== "DELIVERED" && delivery.status !== "CANCELLED"
        }
      />

      <CounterpartCard
        delivery={delivery}
        onContact={onContact}
        isContacting={isContacting}
      />

      <Card className="gap-0 space-y-4 p-3 sm:p-5">
        <h2 className="font-semibold">{t("details.tracking")}</h2>
        <Separator />
        <Timeline steps={delivery.timeline} />

        {delivery.status === "CANCELLED" && <CancellationNote delivery={delivery} />}

      </Card>

      <ShipmentPhotosCard shipmentId={delivery.id} />

      {delivery.status === "DELIVERED" && <ReviewSection delivery={delivery} />}
    </div>
  );
}

/** The person doing the run, while it is still live. */
function isRunner(delivery: DeliveryDetailView): boolean {
  const live = delivery.status !== "DELIVERED" && delivery.status !== "CANCELLED";
  return live && (delivery.role === "carrier" || delivery.role === "driver");
}

/**
 * The client's own attestation, on the screen they are already looking at.
 *
 * Until now the only way to answer was the link in the SMS or the email, so a
 * signed-in client with the delivery open in front of them had to go and find
 * a message. Same fact, third door: it records a confirmation and moves
 * nothing (transport_status_confirmation_spec.md §1).
 *
 * Only the requester sees it. The transporter *moves* the status — a record
 * where they also signed for it would be worth nothing in a dispute — and
 * staff answer on the Expedion lane, where the client they answer for is
 * identified. Milestones the run has not reached are absent rather than
 * disabled, and an answered one shows the answer instead of a button that
 * would fail on a second press.
 */
function ClientAttestationCard({ delivery }: { delivery: DeliveryDetailView }) {
  const t = useTranslations("deliveries.confirmation");
  const { milestones, confirm, pendingMilestone } = useShipmentAttestations(
    delivery.id
  );

  if (delivery.role !== "shipper" || milestones.length === 0) return null;

  return (
    <Card className="gap-0 space-y-4 p-3 sm:p-5">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 font-semibold">
          <BadgeCheck className="h-4 w-4 text-muted-foreground" />
          {t("selfTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("selfLead")}</p>
      </div>
      <Separator />

      <div className="space-y-4">
        {milestones.map((milestone) => (
          <AttestationRow
            key={milestone.milestone}
            attestation={milestone}
            onConfirm={() => confirm(milestone.milestone)}
            isPending={pendingMilestone === milestone.milestone}
          />
        ))}
      </div>

      <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
    </Card>
  );
}

function AttestationRow({
  attestation,
  onConfirm,
  isPending,
}: {
  attestation: MilestoneAttestation;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const t = useTranslations("deliveries.confirmation");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-medium">{t(`milestone.${attestation.milestone}`)}</p>
        {attestation.confirmed && (
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-primary">
            <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
            {attestation.role === "operator"
              ? t("confirmedByOperator")
              : t("confirmedByYou")}
            {attestation.date && (
              <span className="text-muted-foreground">
                · {attestation.date}
              </span>
            )}
          </p>
        )}
      </div>

      {!attestation.confirmed && (
        <Button className="gap-2" onClick={onConfirm} disabled={isPending}>
          {isPending ? (
            <LottieLoader width={20} height={20} />
          ) : (
            <BadgeCheck className="h-4 w-4" />
          )}
          {t(`action.${attestation.milestone}`)}
        </Button>
      )}
    </div>
  );
}

/**
 * What the transporter photographed at each end, for the person whose goods
 * they are.
 *
 * Both groups render even when empty: a client looking for pickup photos on a
 * run that has not been collected should read that from the screen rather than
 * wonder whether the section is missing.
 *
 * Nothing is hidden behind the run being finished, either - a pickup photo is
 * most useful while the goods are still in transit.
 */
function ShipmentPhotosCard({ shipmentId }: { shipmentId: string }) {
  const t = useTranslations("shipmentPhotos");
  const { pickup, delivery, isError, refetch } = useShipmentPhotos(shipmentId);

  return (
    <Card className="gap-0 space-y-4 p-3 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Camera className="h-4 w-4 text-muted-foreground" />
        {t("sectionTitle")}
      </h2>
      <Separator />
      {isError ? (
        <LoadErrorState
          variant="inline"
          title={t("errors.loadFailed")}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <ShipmentPhotoGallery
            title={t("pickupTitle")}
            photos={pickup}
            emptyLabel={t("noneAtPickup")}
          />
          <ShipmentPhotoGallery
            title={t("deliveryTitle")}
            photos={delivery}
            emptyLabel={t("noneAtDelivery")}
          />
        </>
      )}
    </Card>
  );
}

function RouteCard({ delivery }: { delivery: DeliveryDetailView }) {
  const t = useTranslations("deliveries.details");

  return (
    <Card className="gap-0 space-y-4 p-3 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        {t("route")}
      </h2>
      <Separator />
      <div className="grid gap-4 sm:grid-cols-2">
        <Endpoint
          label={t("pickup")}
          address={delivery.pickupAddress}
          date={delivery.scheduledPickup}
          onSite={delivery.pickupStop}
        />
        <Endpoint
          label={t("dropoff")}
          address={delivery.dropoffAddress}
          date={delivery.scheduledDelivery}
          onSite={delivery.dropoffStop}
        />
      </div>
    </Card>
  );
}

function Endpoint({
  label,
  address,
  date,
  onSite,
}: {
  label: string;
  address: string;
  date: string | null;
  onSite: OnSiteDetails;
}) {
  const locale = useDateLocale();
  const t = useTranslations("deliveries.details");

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="font-medium">{address}</p>
      {date && (
        <p className="flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
          <CalendarClock className="h-3.5 w-3.5" />
          {format(new Date(date), "d MMM HH:mm", { locale })}
        </p>
      )}
      {/* What the requester wrote for whoever turns up: it reached the run
          and was shown only on the in-house driver's page (T11). */}
      {onSite.note && (
        <p className="pt-1 text-sm">
          <span className="text-xs text-muted-foreground">{t("accessNote")}</span>
          <br />
          <span className="whitespace-pre-wrap">{onSite.note}</span>
        </p>
      )}
      {(onSite.contactName || onSite.contactPhone) && (
        <p className="pt-1 text-sm">
          <span className="text-xs text-muted-foreground">{t("onSiteContact")}</span>
          <br />
          {onSite.contactName}
          {onSite.contactName && onSite.contactPhone && " · "}
          {onSite.contactPhone && (
            <a
              href={`tel:${onSite.contactPhone.replace(/\s+/g, "")}`}
              className="text-primary underline-offset-2 hover:underline"
            >
              {onSite.contactPhone}
            </a>
          )}
        </p>
      )}
    </div>
  );
}

/** The other party to the run, plus the assigned driver when there is one. */
function CounterpartCard({
  delivery,
  onContact,
  isContacting,
}: {
  delivery: DeliveryDetailView;
  onContact?: () => void;
  isContacting: boolean;
}) {
  const t = useTranslations("deliveries");
  const isShipperView = delivery.role === "shipper";

  return (
    <Card className="gap-0 space-y-4 p-3 sm:p-5">
      <h2 className="font-semibold">
        {isShipperView ? t("details.carrier") : t("details.shipper")}
      </h2>
      <Separator />

      <div className="flex items-center gap-3">
        <Avatar className="h-11 w-11">
          <AvatarImage src={delivery.counterpart.image ?? undefined} />
          <AvatarFallback>
            {initialsOf(delivery.counterpart)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{delivery.counterpart.name}</p>
          {isShipperView && delivery.driver && (
            <p className="truncate text-sm text-muted-foreground">
              {t("details.driver")}: {delivery.driver.name}
            </p>
          )}
        </div>
      </div>

      <CounterpartPhone shipmentId={delivery.id} />

      {/* Keep the person on the other side of this run (favourites_spec.md). */}
      <FavouriteToggle
        kind={isShipperView ? "carrier" : "requester"}
        userId={delivery.counterpart.id}
      />

      <Button
        variant="outline"
        className="w-full gap-2"
        onClick={onContact}
        disabled={isContacting}
      >
        {isContacting ? (
          <LottieLoader width={20} height={20} />
        ) : (
          <MessageCircle className="h-4 w-4" />
        )}
        {isShipperView
          ? t("buttons.contactCarrier")
          : t("buttons.contactShipper")}
      </Button>
    </Card>
  );
}

/**
 * Who stopped it, and why.
 *
 * The free-text reason was all this ever showed, so a client whose transporter
 * dropped out read the same box as one whose own request had been called off.
 * The side and the category are the part that answers the question actually
 * being asked.
 */
function CancellationNote({ delivery }: { delivery: DeliveryDetailView }) {
  const t = useTranslations("shipments.stop");
  const d = useTranslations("deliveries");

  if (!delivery.cancelledBySide && !delivery.cancellationReason) return null;

  return (
    <div className="tone-danger space-y-1 rounded-lg border p-3 text-sm">
      {delivery.cancelledBySide && (
        <p className="font-medium">
          {t(`by.${delivery.cancelledBySide}`)}
          {delivery.cancellationCategory
            ? ` — ${t(`categories.${delivery.cancellationCategory}`)}`
            : ""}
        </p>
      )}
      {delivery.cancellationReason && (
        <p>
          {d("details.cancellationReason")}: {delivery.cancellationReason}
        </p>
      )}
    </div>
  );
}

/**
 * Two-way review, offered once the goods arrived. Eligibility (and the target)
 * come from the reviews service - the UI never re-derives the counterparty.
 */
function ReviewSection({ delivery }: { delivery: DeliveryDetailView }) {
  const t = useTranslations("deliveries");
  const [showModal, setShowModal] = useState(false);
  const { data: eligibility } = useCanReview(delivery.id);

  if (!eligibility) return null;

  if (!eligibility.canReview) {
    if (eligibility.reason !== "ALREADY_REVIEWED") return null;
    return (
      <div className="tone-success flex h-12 w-full items-center justify-center gap-2 rounded-full border font-semibold">
        <Star className="h-5 w-5 fill-current" />
        {t("buttons.reviewed")}
      </div>
    );
  }

  return (
    <>
      <Button
        onClick={() => setShowModal(true)}
        className="h-12 w-full gap-2 rounded-full text-base font-bold"
      >
        <Star className="h-5 w-5" />
        {eligibility.role === "shipper"
          ? t("buttons.rateCarrier")
          : t("buttons.rateShipper")}
      </Button>
      <CreateReviewModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        targetUserId={eligibility.targetUserId}
        targetUserName={delivery.counterpart.name}
        listingId={delivery.listingId}
        shipmentId={delivery.id}
      />
    </>
  );
}
