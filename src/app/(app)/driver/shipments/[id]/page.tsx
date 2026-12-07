"use client";

import { useParams, useRouter } from "next/navigation";
import { ShipmentRouteMap } from "@/features/app/driver/ui";
import { ShipmentActions } from "@/features/app/driver/ui/ShipmentActions";
import { RateClientLink } from "@/features/app/driver/ui/RateClientLink";
import { ShipmentIncidentsSection } from "@/features/app/incidents/ui";
import { ShipmentStatusBadge } from "@/features/app/driver/ui/ShipmentStatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  Calendar,
  Package,
  Weight,
  Box,
  History,
  ArrowLeft,
  BadgeCheck,
  Hourglass,
  Phone,
  Info,
  Building2,
  Truck,
} from "lucide-react";
import { useDriverShipmentDetail } from "@/features/app/driver/hooks/useDriverShipments";
import { ListingReference } from "@/features/app/listing/ui/ListingReference";
import { useEndpointText } from "@/features/app/listing/hooks/useEndpointText";
import type {
  DriverShipmentDetail,
  DriverShipmentListing,
} from "@/features/app/driver/api/shipments.api";
import { useLocale, useTranslations } from "next-intl";
import { PageLoader } from "@/components/ui/page-loader";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { ApiError } from "@/lib/fetcher";
import { stopLine } from "@/lib/route-label";
import Link from "next/link";

/**
 * The driver's view of a run: route, time windows, cargo and history.
 * Commercial terms are stripped server-side for drivers, so nothing
 * price-shaped is rendered here.
 */
export default function ShipmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const t = useTranslations("driver.shipmentDetail");

  const { shipment, isLoading, isError, error, refetch } = useDriverShipmentDetail(id);

  if (isLoading) {
    return <PageLoader />;
  }

  // « Introuvable » only when the server says so; anything else is a failed
  // read, with a retry (no_dead_ends_spec.md §4).
  const gone = error instanceof ApiError && (error.status === 404 || error.status === 403);
  if (isError && !gone) {
    return (
      <LoadErrorState
        variant="page"
        onRetry={() => void refetch()}
        back={{ href: "/driver/shipments", label: t("backToList") }}
      />
    );
  }

  if (!shipment) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-xl font-semibold">{t("notFound")}</h2>
        <Button asChild>
          <Link href="/driver/shipments">{t("backToList")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto p-0 md:p-6 pb-32 md:pb-12">
      {/* Back Button & Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full -ml-2"
            onClick={() => router.back()}
          >
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">
              {shipment.listing?.title || t("shipmentDetails")}
            </h1>
            {/* The job's « Réf. » is the number worth quoting — to support, or
                to the client on the phone. The run's own id is a 21-character
                token nobody can read out, kept only for a run whose job no
                longer resolves (listing_reference_spec.md §3). */}
            {shipment.listing ? (
              <ListingReference
                reference={shipment.listing.reference}
                copyable
                className="mt-1"
              />
            ) : (
              <p className="text-sm text-muted-foreground mt-1">
                {t("shipmentNumber")}
                {id}
              </p>
            )}
          </div>
        </div>
        <ShipmentStatusBadge status={shipment.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left Column - Map and Details */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          <RateClientLink
            shipmentId={shipment.id}
            status={shipment.status}
            origin={shipment.listing?.origin}
          />
          <RouteCard shipment={shipment} />
          <CargoCard shipment={shipment} />
          <TimelineCard shipment={shipment} />
          <ShipmentIncidentsSection
            shipmentId={shipment.id}
            canReport={
              shipment.status !== "DELIVERED" && shipment.status !== "CANCELLED"
            }
          />
        </div>

        {/* Right Column - Actions (Desktop Only) */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="sticky top-24">
            <ShipmentActions shipment={shipment} />
          </div>
        </div>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
        <ShipmentActions shipment={shipment} isMobile />
      </div>
    </div>
  );
}

function RouteCard({ shipment }: { shipment: DriverShipmentDetail }) {
  const t = useTranslations("driver.shipmentDetail");
  const text = useEndpointText();
  const listing = shipment.listing;

  return (
    <Card className="overflow-hidden border">
      <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <MapPin className="w-4 h-4 md:w-5 md:h-5 text-primary" />
          {t("route")}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ShipmentRouteMap
          origin={{
            lat: shipment.pickupLat,
            lng: shipment.pickupLng,
            address: shipment.pickupAddress,
          }}
          destination={{
            lat: shipment.dropoffLat,
            lng: shipment.dropoffLng,
            address: shipment.dropoffAddress,
          }}
        />
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 bg-muted/30">
          <RouteStop
            colorClass="bg-primary"
            label={t("pickup")}
            address={withCountry(
              stopLine(shipment.pickupAddress, listing?.pickupPostalCode, listing?.pickupCity),
              text.country(listing?.pickupCountry)
            )}
            floor={text.floor(listing?.pickupFloor, listing?.pickupHasLift)}
            note={shipment.pickupNote}
            contactName={shipment.pickupContactName}
            contactPhone={shipment.pickupContactPhone}
            scheduledAt={shipment.scheduledPickup}
            scheduledLabel={t("scheduledPickup")}
          />
          <RouteStop
            colorClass="bg-success"
            label={t("dropoff")}
            address={withCountry(
              stopLine(shipment.dropoffAddress, listing?.dropoffPostalCode, listing?.dropoffCity),
              text.country(listing?.dropoffCountry)
            )}
            floor={text.floor(listing?.dropoffFloor, listing?.dropoffHasLift)}
            note={shipment.dropoffNote}
            contactName={shipment.dropoffContactName}
            contactPhone={shipment.dropoffContactPhone}
            scheduledAt={shipment.scheduledDelivery}
            scheduledLabel={t("scheduledDelivery")}
          />
        </div>
      </CardContent>
    </Card>
  );
}

/** The stop's address, and its country when it is not France. */
function withCountry(address: string, country: string | null) {
  return country ? `${address}, ${country}` : address;
}

function RouteStop({
  colorClass,
  label,
  address,
  floor,
  note,
  contactName,
  contactPhone,
  scheduledAt,
  scheduledLabel,
}: {
  colorClass: string;
  label: string;
  address: string;
  /** « 3ᵉ étage · sans ascenseur », as the requester gave it. */
  floor: string | null;
  note: string | null;
  contactName: string | null;
  contactPhone: string | null;
  scheduledAt: string | null;
  scheduledLabel: string;
}) {
  const t = useTranslations("driver.shipmentDetail");
  const locale = useLocale();

  return (
    <div className="flex items-start gap-3">
      <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${colorClass}`} />
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase">
          {label}
        </p>
        <p className="font-medium text-sm md:text-base">{address}</p>
        {floor ? (
          <p className="flex items-center gap-1 text-xs mt-1">
            <Building2 className="w-3 h-3 text-muted-foreground" />
            {floor}
          </p>
        ) : null}
        <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
          <Calendar className="w-3 h-3" />
          {scheduledLabel}:{" "}
          {scheduledAt ? new Date(scheduledAt).toLocaleString(locale) : t("flexible")}
        </p>
        {note ? (
          <p className="flex items-start gap-1 text-xs text-muted-foreground mt-1">
            <Info className="w-3 h-3 mt-0.5 shrink-0" />
            {/* The requester types this under « Détails – conditions d'accès »
                (client_feedback_2026_10_spec.md §9); named the same here. */}
            <span>
              <span className="font-medium text-foreground">
                {t("accessConditions")}
              </span>{" "}
              {note}
            </span>
          </p>
        ) : null}
        {contactPhone ? (
          <a
            href={`tel:${contactPhone}`}
            className="flex items-center gap-1 text-xs text-primary mt-1 font-medium"
          >
            <Phone className="w-3 h-3" />
            {contactName ? `${contactName} — ${contactPhone}` : contactPhone}
          </a>
        ) : null}
      </div>
    </div>
  );
}

function formatDimensions(listing: DriverShipmentListing | null) {
  if (!listing?.lengthCm || !listing.widthCm || !listing.heightCm) return null;
  return `${listing.lengthCm} × ${listing.widthCm} × ${listing.heightCm} cm`;
}

function CargoCard({ shipment }: { shipment: DriverShipmentDetail }) {
  const t = useTranslations("driver.shipmentDetail");
  const tDetail = useTranslations("myJobs.detail");
  const text = useEndpointText();
  const listing = shipment.listing;
  const dimensions = formatDimensions(listing);
  const moveSize =
    listing?.jobKind === "moving"
      ? text.moveSize(listing.movingSurfaceM2, listing.movingVolumeM3)
      : null;

  return (
    <Card className="rounded-xl border">
      <CardHeader className="px-3 sm:px-4 md:px-6">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <Package className="w-4 h-4 md:w-5 md:h-5 text-primary" />
          {t("cargo")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 md:space-y-6 px-3 sm:px-4 md:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {/* A move: its home's size, and a weight that is only derived. */}
          {moveSize && (
            <CargoFact icon={Truck} label={tDetail("moving")} value={moveSize} />
          )}
          {listing && (
            <CargoFact
              icon={Weight}
              label={moveSize ? tDetail("estimatedWeight") : t("weight")}
              value={
                moveSize
                  ? tDetail("approxKg", { weight: listing.weightKg })
                  : `${listing.weightKg} kg`
              }
            />
          )}
          {dimensions && (
            <CargoFact icon={Box} label={t("dimensions")} value={dimensions} />
          )}
          {listing && (
            <CargoFact
              icon={Package}
              label={t("quantity")}
              value={String(listing.quantity)}
            />
          )}
        </div>

        {(listing?.isFragile ||
          listing?.needsHelp ||
          listing?.needsProtection ||
          listing?.needsPackaging) && (
          <div className="flex flex-wrap gap-2">
            {listing.isFragile && (
              <Badge variant="outline">{t("fragile")}</Badge>
            )}
            {listing.needsHelp && (
              <Badge variant="outline">{t("needsHelp")}</Badge>
            )}
            {listing.needsProtection && (
              <Badge variant="outline">{t("needsProtection")}</Badge>
            )}
            {listing.needsPackaging && (
              <Badge variant="outline">{t("needsPackaging")}</Badge>
            )}
          </div>
        )}

        {listing?.description && (
          <div>
            <h3 className="font-medium mb-2 text-sm md:text-base">
              {t("description")}
            </h3>
            <p className="text-muted-foreground leading-relaxed text-sm md:text-base">
              {listing.description}
            </p>
          </div>
        )}

        {shipment.status === "CANCELLED" && (
          <CancellationNote shipment={shipment} />
        )}
      </CardContent>
    </Card>
  );
}

function CargoFact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Weight;
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="w-4 h-4" />
        <span className="text-xs md:text-sm">{label}</span>
      </div>
      <p className="font-medium text-sm md:text-base">{value}</p>
    </div>
  );
}

/**
 * Who stopped this run, and why.
 *
 * A driver reading "annulée" needs to know whether the client called it off or
 * an operator ended it — those are different conversations, and the free-text
 * reason alone never said which.
 */
function CancellationNote({ shipment }: { shipment: DriverShipmentDetail }) {
  const t = useTranslations("driver.shipmentDetail");
  const stop = useTranslations("shipments.stop");

  if (!shipment.cancelledBySide && !shipment.cancellationReason) return null;

  return (
    <div>
      <h3 className="font-medium mb-2 text-sm md:text-base">
        {shipment.cancelledBySide
          ? stop(`by.${shipment.cancelledBySide}`)
          : t("cancellationReason")}
      </h3>
      {shipment.cancellationCategory && (
        <p className="text-sm text-muted-foreground">
          {stop(`categories.${shipment.cancellationCategory}`)}
        </p>
      )}
      {shipment.cancellationReason && (
        <p className="text-muted-foreground leading-relaxed text-sm md:text-base">
          {shipment.cancellationReason}
        </p>
      )}
    </div>
  );
}

function TimelineCard({ shipment }: { shipment: DriverShipmentDetail }) {
  const t = useTranslations("driver.shipmentDetail");
  const tEvents = useTranslations("deliveries.events");
  const locale = useLocale();

  const events = [...shipment.events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  if (events.length === 0) return null;

  return (
    <Card className="rounded-xl border">
      <CardHeader className="px-3 sm:px-4 md:px-6">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <History className="w-4 h-4 md:w-5 md:h-5 text-primary" />
          {t("timeline")}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 sm:px-4 md:px-6">
        <ol className="space-y-4">
          {events.map((event) => (
            <li key={event.id} className="flex items-start gap-3">
              <div className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
              <div>
                <p className="font-medium text-sm md:text-base">
                  {tEvents(event.status)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(event.createdAt).toLocaleString(locale)}
                </p>
                {event.note && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {event.note}
                  </p>
                )}
                <ClientConfirmation
                  shipment={shipment}
                  status={event.status}
                />
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

/** The two steps the client is asked to attest. */
const ATTESTABLE = ["PICKED_UP", "DELIVERED"];

/**
 * Whether the client has signed off on this step, so a driver knows before
 * chasing. Nothing here is actionable by the driver: the client's half of the
 * timeline is theirs to fill in.
 */
function ClientConfirmation({
  shipment,
  status,
}: {
  shipment: DriverShipmentDetail;
  status: string;
}) {
  const t = useTranslations("deliveries.confirmation");
  if (!ATTESTABLE.includes(status)) return null;

  const match = (shipment.confirmations ?? []).find(
    (c) => c.milestone === status
  );

  return (
    <p
      className={`mt-1.5 flex flex-wrap items-center gap-1.5 text-xs ${
        match ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {match ? (
        <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Hourglass className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>
        {!match
          ? t("awaitingClient")
          : match.confirmedByRole === "operator"
            ? t("confirmedByOperator")
            : t("confirmedByClient")}
      </span>
    </p>
  );
}
