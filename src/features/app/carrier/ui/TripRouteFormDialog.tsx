"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DEFAULT_COUNTRY,
  countryCodeFrom,
  isPostalCodeRequired,
  postalCodeExample,
  type JobCountry,
} from "@/lib/countries";
import { CountrySelect } from "@/features/app/create/ui/CountrySelect";
import { Plus, X } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumericInput } from "@/components/ui/numeric-input";
import { NUMERIC_RULES, parseDecimal } from "@/lib/numeric-input";
import { SIZE_PRESET_DIMENSIONS, SIZE_PRESET_IDS, type SizePresetId } from "@/lib/cargo-size";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LocationPickerField,
  type LocationPickerValue,
} from "@/components/ui/location-picker-field";
import type { Vehicle } from "../api/carrier.api";
import { CityField, type CityValue } from "@/components/ui/city-field";
import { MAX_PATH_POINTS } from "@/lib/route-corridor";
import { MAX_TRIP_ARRIVAL_DAYS, MAX_TRIP_DRIVERS, TRIP_VEHICLE_TYPES, type TripVehicleType } from "@/lib/trip-vehicle";
import type {
  CarrierRoute,
  CarrierRouteInput,
  CarrierRouteKind,
} from "../api/trips.api";

/** Stops between the two ends; the path's cap counts the ends too. */
const MAX_WAYPOINTS = MAX_PATH_POINTS - 2;

/** A stop row the carrier has added and not picked a town for yet. */
const PENDING_STOP: CityValue | null = null;

const EMPTY_POINT: LocationPickerValue = {
  address: "",
  city: "",
  postalCode: "",
  lat: null,
  lng: null,
};

const NO_VEHICLE = "none";
const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export /** « Not said »: Radix forbids an empty item value. */
const ARRIVAL_UNSAID = "unsaid";
const ARRIVAL_CHOICES = Array.from({ length: MAX_TRIP_ARRIVAL_DAYS + 1 }, (_, days) => days);

interface FormState {
  label: string;
  kind: CarrierRouteKind;
  origin: LocationPickerValue;
  originCountry: JobCountry;
  destination: LocationPickerValue;
  destinationCountry: JobCountry;
  /** Stops in driving order; a `null` row is one still being typed. */
  waypoints: (CityValue | null)[];
  radiusKm: number;
  daysOfWeek: number[];
  /** `yyyy-mm-dd`, the value a native date input produces. */
  dates: string[];
  vehicleId: string;
  /** « Jusqu'à … », first: the client asked for sizes rather than weight (T15). */
  capacitySize: SizePresetId | "";
  capacityKg: string;
  /** What the trip is driven in; pre-filled from the chosen vehicle (V15). */
  vehicleType: TripVehicleType | "";
  tailLift: boolean;
  /** Text, like every number on a form (gotcha 18); `1` by default (V19). */
  driverCount: string;
  /** m³, optional (V19). */
  maxVolumeM3: string;
  /** Days from leaving to arriving, `""` when not said (V13). */
  arrivalOffsetDays: string;
  notifyOnMatch: boolean;
  isActive: boolean;
  isDiscoverable: boolean;
}

export const blankForm = (): FormState => ({
  label: "",
  kind: "recurring",
  origin: EMPTY_POINT,
  originCountry: DEFAULT_COUNTRY,
  destination: EMPTY_POINT,
  destinationCountry: DEFAULT_COUNTRY,
  waypoints: [],
  radiusKm: 50,
  daysOfWeek: [],
  dates: [],
  vehicleId: NO_VEHICLE,
  capacitySize: "",
  capacityKg: "",
  vehicleType: "",
  tailLift: false,
  driverCount: "1",
  maxVolumeM3: "",
  arrivalOffsetDays: "",
  notifyOnMatch: true,
  isActive: true,
  isDiscoverable: true,
});

function formFromRoute(route: CarrierRoute): FormState {
  return {
    label: route.label ?? "",
    kind: route.kind,
    origin: {
      address: route.originAddress,
      city: route.originCity,
      postalCode: route.originPostalCode,
      lat: route.originLat,
      lng: route.originLng,
    },
    originCountry: countryCodeFrom(route.originCountry) ?? DEFAULT_COUNTRY,
    destination: {
      address: route.destinationAddress,
      city: route.destinationCity,
      postalCode: route.destinationPostalCode,
      lat: route.destinationLat,
      lng: route.destinationLng,
    },
    destinationCountry: countryCodeFrom(route.destinationCountry) ?? DEFAULT_COUNTRY,
    waypoints: (route.waypoints ?? []).map((stop) => ({ ...stop })),
    radiusKm: route.radiusKm,
    daysOfWeek: route.daysOfWeek,
    dates: route.dates.map((d) => d.date.slice(0, 10)),
    vehicleId: route.vehicleId ?? NO_VEHICLE,
    capacitySize: route.capacitySize ?? "",
    capacityKg: route.capacityKg === null ? "" : String(route.capacityKg),
    vehicleType: route.vehicleType ?? "",
    tailLift: route.tailLift ?? false,
    driverCount: String(route.driverCount ?? 1),
    maxVolumeM3: route.maxVolumeM3 == null ? "" : String(route.maxVolumeM3),
    arrivalOffsetDays: route.arrivalOffsetDays == null ? "" : String(route.arrivalOffsetDays),
    notifyOnMatch: route.notifyOnMatch,
    isActive: route.isActive,
    isDiscoverable: route.isDiscoverable,
  };
}

/**
 * What still stands between the form and « Créer », or null when nothing does.
 * A trip is a town and a postcode at each end plus when; the street and the pin
 * are optional (the server finds a pin), and a button that stays grey without a
 * reason reads as broken (client feedback 2026-11-06, B03).
 */
export function missingFor(form: FormState): "origin" | "destination" | "days" | "dates" | null {
  // A country whose postal format is unknown asks for none (postal_codes_abroad_spec.md §5).
  const placed = (point: LocationPickerValue, country: JobCountry) =>
    Boolean(point.city && (point.postalCode || !isPostalCodeRequired(country)));
  if (!placed(form.origin, form.originCountry)) return "origin";
  if (!placed(form.destination, form.destinationCountry)) return "destination";
  if (form.kind === "recurring") return form.daysOfWeek.length > 0 ? null : "days";
  return form.dates.length > 0 ? null : "dates";
}

export function toInput(form: FormState): CarrierRouteInput {
  const point = (value: LocationPickerValue) => ({
    // A trip runs town to town: the street box is gone (T17), and a street
    // kept from an older trip is dropped on its next save.
    address: "",
    city: value.city,
    postalCode: value.postalCode,
    // Only a pin the map actually gave; the server looks one up otherwise.
    ...(value.lat !== null && value.lng !== null ? { lat: value.lat, lng: value.lng } : {}),
  });

  // « 45,5 » is 45.5: `parseFloat` stopped at the comma (gotcha 18).
  const capacity = parseDecimal(form.capacityKg);
  const volume = parseDecimal(form.maxVolumeM3);
  const drivers = Math.round(parseDecimal(form.driverCount) ?? 1);

  return {
    label: form.label.trim() || undefined,
    kind: form.kind,
    origin: point(form.origin),
    originCountry: form.originCountry,
    destination: point(form.destination),
    destinationCountry: form.destinationCountry,
    // A row left empty names no town and is not a stop.
    waypoints: form.waypoints
      .filter((stop): stop is CityValue => stop !== null)
      // The search names a town with its region and country; the schema keeps 120.
      .map(({ label, lat, lng }) => ({ label: label.slice(0, 120).trim(), lat, lng })),
    radiusKm: form.radiusKm,
    // Only the field the kind allows travels; the server rejects the other.
    daysOfWeek: form.kind === "recurring" ? form.daysOfWeek : undefined,
    dates:
      form.kind === "occasional"
        ? form.dates.map((d) => new Date(`${d}T00:00:00`).toISOString())
        : undefined,
    vehicleId: form.vehicleId === NO_VEHICLE ? null : form.vehicleId,
    capacitySize: form.capacitySize || null,
    capacityKg: capacity !== null && capacity > 0 ? capacity : null,
    vehicleType: form.vehicleType || null,
    tailLift: form.tailLift,
    driverCount: Math.min(MAX_TRIP_DRIVERS, Math.max(1, drivers)),
    maxVolumeM3: volume !== null && volume > 0 ? volume : null,
    arrivalOffsetDays: form.arrivalOffsetDays === "" ? null : Number(form.arrivalOffsetDays),
    notifyOnMatch: form.notifyOnMatch,
    isActive: form.isActive,
    isDiscoverable: form.isDiscoverable,
  };
}

interface TripRouteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  route: CarrierRoute | null;
  vehicles: Vehicle[];
  isSaving: boolean;
  onSubmit: (input: CarrierRouteInput) => void;
}

/**
 * Declaring a trip. The two endpoints go through the shared
 * `LocationPickerField` — it already searches Nominatim, drags a pin,
 * reverse-geocodes and refuses anywhere outside the end's country, in both
 * languages and both themes. Each end has its own country, so a trip may start
 * or finish abroad.
 */
export function TripRouteFormDialog({
  open,
  onOpenChange,
  route,
  vehicles,
  isSaving,
  onSubmit,
}: TripRouteFormDialogProps) {
  const t = useTranslations("carrier.trips.form");
  const where = useTranslations("create.where");
  const [form, setForm] = useState<FormState>(blankForm);
  const [pendingDate, setPendingDate] = useState("");
  const missing = missingFor(form);
  const postalHint = (country: JobCountry) => {
    const example = postalCodeExample(country);
    return example ? where("postalCodeExample", { example }) : where("postalCodeOptional");
  };

  // Reopening for a different trip must not show the previous one's answers.
  useEffect(() => {
    if (!open) return;
    setForm(route ? formFromRoute(route) : blankForm());
    setPendingDate("");
  }, [open, route]);

  const patch = (next: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...next }));

  const addDate = () => {
    if (!pendingDate || form.dates.includes(pendingDate)) return;
    patch({ dates: [...form.dates, pendingDate].sort() });
    setPendingDate("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{route ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="trip-label">{t("label")}</Label>
            <Input
              id="trip-label"
              value={form.label}
              onChange={(e) => patch({ label: e.target.value })}
              placeholder={t("labelPlaceholder")}
            />
          </div>

          <div className="space-y-2">
            <Label>{t("kind")}</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={form.kind}
              onValueChange={(value) =>
                value && patch({ kind: value as CarrierRouteKind })
              }
              className="w-full"
            >
              <ToggleGroupItem value="recurring" className="flex-1">
                {t("kinds.recurring")}
              </ToggleGroupItem>
              <ToggleGroupItem value="occasional" className="flex-1">
                {t("kinds.occasional")}
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          {/* V14: a trip is « ville de départ / ville d'arrivée / date », the way
              the client sketched it. The countries, which are France for almost
              everyone, fold away — and stay open for a trip that leaves it. */}
          <details
            className="rounded-lg border border-border p-3"
            open={form.originCountry !== DEFAULT_COUNTRY || form.destinationCountry !== DEFAULT_COUNTRY}
          >
            <summary className="cursor-pointer text-sm font-medium">{t("countries")}</summary>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="trip-origin-country" className="text-xs text-muted-foreground">
                  {t("origin")}
                </Label>
                <CountrySelect
                  id="trip-origin-country"
                  value={form.originCountry}
                  onChange={(originCountry) => patch({ originCountry, origin: EMPTY_POINT })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trip-destination-country" className="text-xs text-muted-foreground">
                  {t("destination")}
                </Label>
                <CountrySelect
                  id="trip-destination-country"
                  value={form.destinationCountry}
                  onChange={(destinationCountry) =>
                    patch({ destinationCountry, destination: EMPTY_POINT })
                  }
                />
              </div>
            </div>
          </details>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("origin")}</Label>
              <LocationPickerField
                // Remounted per country: the map opens on, and is held to, it.
                key={form.originCountry}
                id="trip-origin"
                countryCode={form.originCountry}
                postalCodePlaceholder={postalHint(form.originCountry)}
                townOnly
                value={form.origin}
                onChange={(origin) => patch({ origin })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("destination")}</Label>
              <LocationPickerField
                key={form.destinationCountry}
                id="trip-destination"
                countryCode={form.destinationCountry}
                postalCodePlaceholder={postalHint(form.destinationCountry)}
                townOnly
                value={form.destination}
                onChange={(destination) => patch({ destination })}
              />
            </div>
          </div>

          <StopList
            stops={form.waypoints}
            onChange={(waypoints) => patch({ waypoints })}
          />

          {form.kind === "recurring" ? (
            <WeekdayPicker
              value={form.daysOfWeek}
              onChange={(daysOfWeek) => patch({ daysOfWeek })}
            />
          ) : (
            <DateList
              dates={form.dates}
              pending={pendingDate}
              onPendingChange={setPendingDate}
              onAdd={addDate}
              onRemove={(date) =>
                patch({ dates: form.dates.filter((d) => d !== date) })
              }
            />
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t("radius")}</Label>
              <span className="font-mono text-sm text-muted-foreground">
                {form.radiusKm} km
              </span>
            </div>
            <Slider
              min={5}
              max={300}
              step={5}
              value={[form.radiusKm]}
              onValueChange={([radiusKm]) => patch({ radiusKm })}
            />
            <p className="text-xs text-muted-foreground">{t("radiusHint")}</p>
          </div>

          {/* Optional (V13): only a trip that spans days has anything to say. */}
          <div className="space-y-2">
            <Label htmlFor="trip-arrival">{t("arrival")}</Label>
            <Select
              value={form.arrivalOffsetDays === "" ? ARRIVAL_UNSAID : form.arrivalOffsetDays}
              onValueChange={(next) =>
                patch({ arrivalOffsetDays: next === ARRIVAL_UNSAID ? "" : next })
              }
            >
              <SelectTrigger id="trip-arrival" className="sm:max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ARRIVAL_UNSAID}>{t("arrivalUnsaid")}</SelectItem>
                {ARRIVAL_CHOICES.map((days) => (
                  <SelectItem key={days} value={String(days)}>
                    {t("arrivalAfter", { days })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t("arrivalHint")}</p>
          </div>

          <CapacitySizeField
            value={form.capacitySize}
            onChange={(capacitySize) => patch({ capacitySize })}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("vehicle")}</Label>
              <Select
                value={form.vehicleId}
                onValueChange={(vehicleId) => patch({ vehicleId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("vehiclePlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_VEHICLE}>{t("noVehicle")}</SelectItem>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {vehicle.plateNumber} · {vehicle.type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trip-capacity">{t("capacity")}</Label>
              <NumericInput
                id="trip-capacity"
                rules={NUMERIC_RULES.KG}
                value={form.capacityKg}
                onChange={(e) => patch({ capacityKg: e.target.value })}
                placeholder={t("capacityPlaceholder")}
              />
            </div>
          </div>

          <VehicleTypeFields
            form={form}
            vehicles={vehicles}
            onChange={patch}
          />

          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor="trip-notify">{t("notify")}</Label>
              <p className="text-xs text-muted-foreground">{t("notifyHint")}</p>
            </div>
            <Switch
              id="trip-notify"
              checked={form.notifyOnMatch}
              onCheckedChange={(notifyOnMatch) => patch({ notifyOnMatch })}
            />
          </div>

          {/* The hint spells the disclosure out in full because this is the
              only place the carrier consents to it, and the trajets declared
              before the switch existed were promised « Vous seul le voyez »
              (carriers_on_route_spec.md §4). */}
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor="trip-discoverable">{t("discoverableLabel")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("discoverableHint")}
              </p>
            </div>
            <Switch
              id="trip-discoverable"
              checked={form.isDiscoverable}
              onCheckedChange={(isDiscoverable) => patch({ isDiscoverable })}
            />
          </div>
        </div>

        {missing && (
          <p className="text-muted-foreground text-sm" role="status">
            {t(`missing.${missing}`)}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button
            disabled={missing !== null || isSaving}
            onClick={() => onSubmit(toInput(form))}
          >
            {route ? t("save") : t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WeekdayPicker({
  value,
  onChange,
}: {
  value: number[];
  onChange: (days: number[]) => void;
}) {
  const t = useTranslations("carrier.trips");

  return (
    <div className="space-y-2">
      <Label>{t("form.days")}</Label>
      <ToggleGroup
        type="multiple"
        variant="outline"
        value={value.map(String)}
        onValueChange={(days) => onChange(days.map(Number).sort())}
        className="w-full flex-wrap"
      >
        {ISO_WEEKDAYS.map((day) => (
          <ToggleGroupItem key={day} value={String(day)} className="flex-1">
            {t(`weekdaysShort.${day}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function DateList({
  dates,
  pending,
  onPendingChange,
  onAdd,
  onRemove,
}: {
  dates: string[];
  pending: string;
  onPendingChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (date: string) => void;
}) {
  const t = useTranslations("carrier.trips.form");

  return (
    <div className="space-y-2">
      <Label htmlFor="trip-date">{t("dates")}</Label>
      <div className="flex gap-2">
        <Input
          id="trip-date"
          type="date"
          value={pending}
          onChange={(e) => onPendingChange(e.target.value)}
        />
        <Button type="button" variant="outline" onClick={onAdd}>
          <Plus className="h-4 w-4" />
          {t("addDate")}
        </Button>
      </div>

      {dates.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {dates.map((date) => (
            <Badge key={date} variant="secondary" className="gap-1 font-mono">
              {date}
              <button
                type="button"
                onClick={() => onRemove(date)}
                aria-label={t("removeDate")}
                className="ml-1 rounded-sm hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The trip's free space as the sizes `/create` offers (T15): XS…XXL, the same
 * « Jusqu'à L × l × h cm » a requester picks from, so a trip and a job speak
 * one vocabulary. Optional: pressing the chosen size again clears it.
 */
export function CapacitySizeField({
  value,
  onChange,
}: {
  value: SizePresetId | "";
  onChange: (value: SizePresetId | "") => void;
}) {
  const t = useTranslations("carrier.trips.form");
  const sizes = useTranslations("create.what");
  const chosen = value ? SIZE_PRESET_DIMENSIONS[value] : null;

  return (
    <div className="space-y-2">
      <Label id="trip-capacity-size">{t("capacitySize")}</Label>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-labelledby="trip-capacity-size"
        value={value}
        onValueChange={(next) => onChange((next as SizePresetId) || "")}
        className="grid w-full grid-cols-6"
      >
        {SIZE_PRESET_IDS.map((id) => (
          <ToggleGroupItem key={id} value={id} className="font-semibold">
            {sizes(`sizePresets.${id}.label`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs text-muted-foreground">
        {chosen && value
          ? `${sizes("sizeUpTo", chosen)} · ${sizes(`sizePresets.${value}.example`)}`
          : t("capacitySizeHint")}
      </p>
    </div>
  );
}

/**
 * The towns the trip passes through, in driving order. The same « étapes » the
 * board search has, kept on the trajet so matching follows the road actually
 * driven (client_answers_2026_12_13_spec.md §3). A stop is picked from the
 * suggestions, never typed: only a picked town has a pin.
 */
function StopList({
  stops,
  onChange,
}: {
  stops: (CityValue | null)[];
  onChange: (stops: (CityValue | null)[]) => void;
}) {
  const t = useTranslations("carrier.trips.form");
  const setStop = (index: number) => (place: CityValue | null) => {
    const next = [...stops];
    next[index] = place;
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <Label>{t("stops")}</Label>
      <p className="text-xs text-muted-foreground">{t("stopsHint")}</p>
      {stops.map((stop, index) => (
        // Keyed by position: a key that moves with the value remounts the
        // field mid-typing and takes the focus with it.
        <div key={index} className="flex items-center gap-2">
          <CityField
            id={`trip-stop-${index}`}
            value={stop}
            onChange={setStop(index)}
            placeholder={t("stopPlaceholder", { n: index + 1 })}
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label={t("removeStop", { n: index + 1 })}
            onClick={() => onChange(stops.filter((_, at) => at !== index))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={stops.length >= MAX_WAYPOINTS}
        onClick={() => onChange([...stops, PENDING_STOP])}
      >
        <Plus className="h-4 w-4" />
        {t("addStop")}
      </Button>
    </div>
  );
}

/**
 * What the trip is driven in, the tail lift, how many drivers and the largest
 * load (V15, V19). The type is pre-filled from the registered vehicle the first
 * time one is chosen and stays the driver's to change; the type and the tail
 * lift are shown to a requester on the carrier card, the driver count and the
 * volume are not (carriers_on_route_spec.md §4.6).
 */
function VehicleTypeFields({
  form,
  vehicles,
  onChange,
}: {
  form: FormState;
  vehicles: Vehicle[];
  onChange: (next: Partial<FormState>) => void;
}) {
  const t = useTranslations("carrier.trips.form");
  const types = useTranslations("carrier.trips.vehicleTypes");
  // The chosen vehicle's own type, offered as a one-tap pre-fill rather than
  // applied silently: « petit fourgon » and « fourgon » share a vehicle row.
  const registered = vehicles.find((v) => v.id === form.vehicleId);
  const suggestion = registered ? typeOfVehicle(registered.type) : null;

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label id="trip-vehicle-type">{t("vehicleType")}</Label>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby="trip-vehicle-type"
          value={form.vehicleType}
          onValueChange={(next) => onChange({ vehicleType: (next as TripVehicleType) || "" })}
          className="grid w-full grid-cols-2 sm:grid-cols-3"
        >
          {TRIP_VEHICLE_TYPES.map((id) => (
            <ToggleGroupItem key={id} value={id} className="text-xs sm:text-sm">
              {types(id)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {suggestion && form.vehicleType === "" && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() =>
              onChange({
                vehicleType: suggestion,
                ...(registered?.type === "hayon_tailgate" ? { tailLift: true } : {}),
              })
            }
          >
            {t("vehicleTypeUse", { type: types(suggestion) })}
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border p-3 sm:p-4">
        <Label htmlFor="trip-tail-lift">{t("tailLift")}</Label>
        <Switch
          id="trip-tail-lift"
          checked={form.tailLift}
          onCheckedChange={(tailLift) => onChange({ tailLift })}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="trip-drivers">{t("driverCount")}</Label>
          <NumericInput
            id="trip-drivers"
            rules={NUMERIC_RULES.COUNT}
            value={form.driverCount}
            onChange={(e) => onChange({ driverCount: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="trip-volume">{t("maxVolume")}</Label>
          <NumericInput
            id="trip-volume"
            rules={NUMERIC_RULES.VOLUME}
            value={form.maxVolumeM3}
            onChange={(e) => onChange({ maxVolumeM3: e.target.value })}
            placeholder={t("maxVolumePlaceholder")}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("vehicleFieldsHint")}</p>
    </div>
  );
}

/** A registered vehicle's body type read as the trip's type (V15). */
export function typeOfVehicle(type: string): TripVehicleType | null {
  switch (type) {
    case "little_car":
    case "berline":
    case "break":
    case "van":
    case "truck":
      return type;
    // A 20 m³ lorry and a tail-lift lorry are both a « camion » here; the
    // tail lift is its own switch.
    case "truck_20m3":
    case "hayon_tailgate":
      return "truck";
    default:
      return null;
  }
}
