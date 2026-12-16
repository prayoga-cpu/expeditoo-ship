"use client";

import { useState } from "react";
import Link from "next/link";
import { Truck, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NumericInput } from "@/components/ui/numeric-input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { useVehicles } from "@/features/app/carrier/hooks/useCarrier";
import { useVehicleLabel } from "@/features/app/carrier/hooks/useVehicleLabel";
import { useSubmitOffer } from "../hooks/useCarrierOffers";
import { OfferSlotsField } from "./OfferSlotsField";
import { useAvailabilityText } from "@/features/app/listing/ui/AvailabilityLine";
import type { Job } from "@/features/app/listing/types";
import type { OfferSlotInput } from "@/lib/offer-slots";
import { formatCurrency } from "@/lib/currency";
import {
  NUMERIC_RULES,
  centsToInput,
  parseCents,
} from "@/lib/numeric-input";

interface SubmitOfferFormProps {
  job: Job;
}

const euros = formatCurrency;

/**
 * The carrier's side of the reverse auction.
 *
 * Vehicles too small for the load are shown but disabled, rather than hidden:
 * a carrier who cannot see why their van is missing will assume the form is
 * broken. The server re-checks capacity regardless.
 *
 * Timing is a set of proposed slots rather than one datetime — a driver free on
 * the 25th or the 27th should be able to say both, and whoever awards the job
 * books one of them (offer_time_slots_spec.md).
 */
export function SubmitOfferForm({ job }: SubmitOfferFormProps) {
  const t = useTranslations("listing.bid.form");
  const locale = useLocale();
  const vehicleLabel = useVehicleLabel();
  const { data: vehicles, isLoading } = useVehicles();
  const submitOffer = useSubmitOffer(job.id);

  const [vehicleId, setVehicleId] = useState("");
  // The budget as the box shows money — « 89,90 » in French, where
  // `String(cents / 100)` wrote « 89.9 » (numeric_input_spec.md §6).
  const [priceEuros, setPriceEuros] = useState(() =>
    centsToInput(job.budgetCents, locale)
  );
  const [slots, setSlots] = useState<OfferSlotInput[]>([]);
  const [deliveryLeadDays, setDeliveryLeadDays] = useState(0);
  const [message, setMessage] = useState("");
  // « Envoyer l'offre » first shows what will be sent; « Confirmer » sends it
  // (client feedback 2026-11-06, B02).
  const [confirming, setConfirming] = useState(false);
  // The requester's weekdays and times of day for the pickup, right where the
  // carrier picks slots. A preference: a flexible job still takes slots
  // outside it (request_availability_spec.md §6–7).
  const pickupPreference = useAvailabilityText(job.pickupDays, job.pickupPeriods, {
    from: job.pickupTimeFrom,
    to: job.pickupTimeTo,
  });

  if (isLoading) return null;

  if (!vehicles || vehicles.length === 0) {
    return (
      <CenteredEmptyState
        icon={Truck}
        title={t("noVehicleTitle")}
        description={t("noVehicleDescription")}
      >
        <Button asChild>
          <a href="/carrier/fleet">{t("noVehicleCta")}</a>
        </Button>
      </CenteredEmptyState>
    );
  }

  const fits = (v: (typeof vehicles)[number]) => {
    if (v.maxWeightKg < job.weightKg) return false;
    const pairs: [number | null, number | null][] = [
      [job.lengthCm, v.maxLengthCm],
      [job.widthCm, v.maxWidthCm],
      [job.heightCm, v.maxHeightCm],
    ];
    return pairs.every(([need, have]) =>
      need != null && have != null ? have >= need : true
    );
  };

  // Read on the digits, so « 40,05 » is 4005 cents and a blank box is none.
  // On a fixed-price request the price is the budget, whatever the box held.
  const fixed = Boolean(job.isFixedPrice);
  const priceCents = fixed ? job.budgetCents : parseCents(priceEuros);
  // A driver with one vehicle that fits has nothing to choose: pick it for
  // them, or the button stays dark behind a dropdown they never opened
  // (client feedback 2026-11-06, B01).
  const usable = vehicles.filter((v) => fits(v) && v.isActive);
  const chosenVehicleId =
    vehicleId || (usable.length === 1 ? usable[0].id : "");
  // What still blocks the button, in the order the form reads, so a disabled
  // button always says why.
  const missing = !chosenVehicleId
    ? "missingVehicle"
    : priceCents === null || priceCents < 100
      ? "missingPrice"
      : slots.length === 0
        ? "missingSlots"
        : null;
  const canSubmit = missing === null && !submitOffer.isPending;

  return (
    <Card className="gap-0 space-y-5 p-3 sm:p-6">
      <div>
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t(job.isFixedPrice ? "fixedBudget" : "budget", { price: euros(job.budgetCents) })}
          {job.offersCount > 0 &&
            ` · ${t("rivals", { count: job.offersCount })}`}
        </p>
      </div>

      <div>
        <Label htmlFor="vehicle">{t("vehicle")}</Label>
        <Select value={chosenVehicleId} onValueChange={setVehicleId}>
          <SelectTrigger id="vehicle">
            <SelectValue placeholder={t("vehiclePlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {vehicles.map((vehicle) => {
              const suitable = fits(vehicle);
              return (
                <SelectItem
                  key={vehicle.id}
                  value={vehicle.id}
                  disabled={!suitable || !vehicle.isActive}
                >
                  {vehicle.plateNumber} · {vehicleLabel(vehicle)}
                  {!suitable && ` — ${t("vehicleTooSmall")}`}
                  {suitable && !vehicle.isActive && ` — ${t("vehicleInactive")}`}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {/* Every option greyed out reads as a broken form; say why, and where
            a vehicle that fits is added (no_dead_ends_spec.md §6). */}
        {!vehicles.some((v) => fits(v) && v.isActive) && (
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-warning">
            <TriangleAlert className="h-3.5 w-3.5" />
            {t("noVehicleFits")}
            <Link href="/carrier/fleet" className="font-medium underline underline-offset-2">
              {t("noVehicleCta")}
            </Link>
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="price">{t("price")}</Label>
        <NumericInput
          id="price"
          rules={NUMERIC_RULES.MONEY}
          value={fixed ? centsToInput(job.budgetCents, locale) : priceEuros}
          onChange={(e) => setPriceEuros(e.target.value)}
          readOnly={fixed}
          aria-describedby={fixed ? "price-fixed" : undefined}
        />
        {fixed && (
          <p id="price-fixed" className="mt-1 text-xs text-muted-foreground">
            {t("priceFixed")}
          </p>
        )}
      </div>

      {pickupPreference && (
        <p className="text-sm text-muted-foreground">
          {t("pickupPreference", { value: pickupPreference })}
        </p>
      )}

      <OfferSlotsField
        slots={slots}
        onSlotsChange={setSlots}
        deliveryLeadDays={deliveryLeadDays}
        onDeliveryLeadChange={setDeliveryLeadDays}
        window={{
          from: new Date(job.pickupFrom),
          until: new Date(job.pickupUntil),
          isFlexible: job.isFlexible,
          windows: job.pickupWindows?.map((span) => ({
            from: new Date(span.from),
            until: new Date(span.until),
          })),
        }}
      />

      <div>
        <Label htmlFor="message">{t("message")}</Label>
        <Textarea
          id="message"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("messagePlaceholder")}
        />
      </div>

      {confirming && canSubmit && priceCents !== null ? (
        <div className="space-y-3 rounded-xl border bg-muted/40 p-4" role="group" aria-label={t("confirmTitle")}>
          <p className="font-medium">{t("confirmTitle")}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t("price")}</dt>
            <dd className="font-medium">{euros(priceCents)}</dd>
            <dt className="text-muted-foreground">{t("vehicle")}</dt>
            <dd>{vehicles.find((v) => v.id === chosenVehicleId)?.plateNumber}</dd>
            <dt className="text-muted-foreground">{t("confirmDays")}</dt>
            <dd>{new Set(slots.map((x) => x.day)).size}</dd>
          </dl>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t("confirmEdit")}
            </Button>
            <Button
              disabled={submitOffer.isPending}
              onClick={() =>
                submitOffer.mutate({
                  vehicleId: chosenVehicleId,
                  priceCents,
                  slots,
                  deliveryLeadDays,
                  // Resolved server-side into instants, so "matin" is the driver's
                  // morning and not the (UTC) server's.
                  tzOffset: new Date().getTimezoneOffset(),
                  message: message || undefined,
                })
              }
            >
              {submitOffer.isPending ? t("submitting") : t("confirm")}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          className="w-full"
          disabled={!canSubmit}
          onClick={() => setConfirming(true)}
        >
          {t("submit")}
        </Button>
      )}
      {missing && (
        <p className="text-muted-foreground -mt-2 text-center text-sm" role="status">
          {t(missing)}
        </p>
      )}
    </Card>
  );
}
