"use client";

import { useId, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MAX_PICKUP_DATES } from "@/lib/pickup-windows";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toDayString, weekdaysBetween } from "@/lib/availability-window";
import { cn } from "@/lib/utils";
import { FieldError } from "./FieldError";
import { DetailsToggle, folded, useDetails, type Details } from "./MoreDetails";
import { MOMENT_FORMAT, PickupPublicationNotice } from "./PublicationNotice";
import type { PublicationIssues } from "../publication";
import {
  ANY_PERIOD,
  ISO_WEEKDAYS,
  TIME_SLOTS,
  TIMING_MODES,
  defaultHourForSlot,
  dropoffModeOf,
  hourOptions,
  switchDropoffMode,
  switchTimingMode,
  togglePeriods,
  type EndpointTiming,
  type ExactSlot,
  type IsoWeekday,
  type TimeSlot,
  type TimingMode,
  type TimingState,
} from "../timing";

interface TimingFieldProps {
  timing: TimingState;
  onChange: (next: TimingState) => void;
  pickupError?: string;
  dropoffError?: string;
  pickupDaysError?: string;
  dropoffDaysError?: string;
  /** The derived pickup start, when passed slots pushed it later. */
  pickupClampedFrom?: string | null;
  publication: PublicationIssues;
  /** Optional exact hours at each end (client feedback 2026-11-06, A01). */
  hours?: Record<"pickup" | "dropoff", { from: string; to: string }>;
  onHoursChange?: (side: "pickup" | "dropoff", next: { from: string; to: string }) => void;
  hoursError?: Partial<Record<"pickup" | "dropoff", string | undefined>>;
}

/**
 * "Flexible or exact?", asked once, then answered at the right granularity for
 * each answer. Exact wants an instant a person actually thinks in — a day, a
 * time of day, an hour within it. Flexible wants a range a carrier can work
 * around, the weekdays and the times of day someone is there
 * (request_availability_spec.md §5). `resolveTimingWindows` (../timing.ts)
 * turns either shape into the fields the schema validates — this component
 * never touches them directly.
 */
export function TimingField({
  timing,
  onChange,
  pickupError,
  dropoffError,
  pickupDaysError,
  dropoffDaysError,
  pickupClampedFrom,
  publication,
  hours,
  onHoursChange,
  hoursError,
}: TimingFieldProps) {
  const t = useTranslations("create.when");
  const format = useFormatter();
  const today = toDayString(new Date());
  // The exact hours are the step's fold on a phone: optional at both ends,
  // and open the moment one is set or refused (create_redesign_spec.md §3.2).
  const details = useDetails(
    Boolean(
      hours?.pickup.from ||
        hours?.pickup.to ||
        hours?.dropoff.from ||
        hours?.dropoff.to ||
        hoursError?.pickup ||
        hoursError?.dropoff
    )
  );

  return (
    <div className="space-y-3 sm:space-y-5">
      <div>
        <Label>{t("modeLabel")}</Label>
        <ToggleGroup
          type="single"
          variant="outline"
          value={timing.mode}
          onValueChange={(next) =>
            next && onChange(switchTimingMode(timing, next as TimingMode))
          }
          className="w-full"
        >
          {TIMING_MODES.map((mode) => (
            <ToggleGroupItem key={mode} value={mode} className="flex-1">
              {t(`mode.${mode}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          {t(`mode.${timing.mode}Hint`)}
        </p>
      </div>

      <EndpointTimingFields
        side="pickup"
        title={t("pickupTitle")}
        mode={timing.mode}
        severalDates
        value={timing.pickup}
        minDate={today}
        onChange={(pickup) => onChange({ ...timing, pickup })}
        error={pickupError}
        daysError={pickupDaysError}
        hours={hours?.pickup}
        onHoursChange={onHoursChange && ((next) => onHoursChange("pickup", next))}
        hoursError={hoursError?.pickup}
        details={details}
      >
        {pickupClampedFrom && !publication.pickup && (
          <p className="text-xs text-muted-foreground">
            {t("clampedFrom", {
              from: format.dateTime(new Date(pickupClampedFrom), MOMENT_FORMAT),
            })}
          </p>
        )}
        <PickupPublicationNotice publication={publication} />
      </EndpointTimingFields>
      <EndpointTimingFields
        side="dropoff"
        title={t("dropoffTitle")}
        mode={dropoffModeOf(timing)}
        // The delivery answers for itself (R12): it follows the pickup until
        // this toggle is pressed (timing_per_end_spec.md §2).
        header={
          <div>
            <Label>{t("dropoffModeLabel")}</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={dropoffModeOf(timing)}
              onValueChange={(next) =>
                next && onChange(switchDropoffMode(timing, next as TimingMode))
              }
              className="w-full"
            >
              {TIMING_MODES.map((mode) => (
                <ToggleGroupItem key={mode} value={mode} className="flex-1">
                  {t(`mode.${mode}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        }
        value={timing.dropoff}
        minDate={timing.pickup.date || today}
        onChange={(dropoff) => onChange({ ...timing, dropoff })}
        error={dropoffError}
        daysError={dropoffDaysError}
        hours={hours?.dropoff}
        onHoursChange={onHoursChange && ((next) => onHoursChange("dropoff", next))}
        hoursError={hoursError?.dropoff}
        details={details}
      />
      {hours && onHoursChange && <DetailsToggle details={details} hint={t("detailsHint")} />}
    </div>
  );
}

/**
 * Four labels, one of them « N'importe quand »: below `sm` they are four
 * separate pills on one row, at 12px with « N'importe quand » on two lines —
 * two rows of two took 80px of every end (mobile_density_spec.md §9) — and they
 * join into one segmented bar from `sm` up.
 */
const PERIOD_GROUP =
  "flex-nowrap gap-1 data-[variant=outline]:shadow-none sm:gap-0 sm:data-[variant=outline]:shadow-xs";
const PERIOD_ITEM = [
  "h-auto min-h-9 basis-0 px-1 py-1.5 text-xs whitespace-normal text-center leading-tight",
  "rounded-md data-[variant=outline]:border-l",
  "sm:px-2 sm:text-sm sm:rounded-none sm:first:rounded-l-md sm:last:rounded-r-md",
  "sm:data-[variant=outline]:border-l-0 sm:data-[variant=outline]:first:border-l",
].join(" ");

function EndpointTimingFields({
  side,
  title,
  mode,
  value,
  minDate,
  onChange,
  error,
  daysError,
  hours,
  onHoursChange,
  hoursError,
  details,
  header,
  severalDates = false,
  children,
}: {
  details: Details;
  /** Shown above the end's fields: the delivery's own toggle. */
  header?: ReactNode;
  /** The pickup on « date précise » may name further days (R14). */
  severalDates?: boolean;
  side: "pickup" | "dropoff";
  title: string;
  mode: TimingMode;
  value: EndpointTiming;
  minDate: string;
  onChange: (next: EndpointTiming) => void;
  error?: string;
  daysError?: string;
  hours?: { from: string; to: string };
  onHoursChange?: (next: { from: string; to: string }) => void;
  hoursError?: string;
  children?: ReactNode;
}) {
  const t = useTranslations("create.when");

  return (
    <section className="space-y-3 rounded-lg border border-border p-3">
      <h3 className="font-medium">{title}</h3>
      {header}

      {mode === "exact" ? (
        <>
          <div>
            <Label htmlFor={`${side}-date`}>{t("dateLabel")}</Label>
            <Input
              id={`${side}-date`}
              type="date"
              aria-required="true"
              min={minDate}
              value={value.date}
              onChange={(e) => onChange({ ...value, date: e.target.value })}
            />
          </div>

          {severalDates && (
            <MoreDatesField side={side} value={value} minDate={minDate} onChange={onChange} />
          )}

          <div>
            <Label>{t("slotLabel")}</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={value.slot}
              onValueChange={(next) => {
                if (!next) return;
                const slot = next as ExactSlot;
                // The whole day keeps the hour last chosen, out of sight.
                onChange(
                  slot === ANY_PERIOD
                    ? { ...value, slot }
                    : { ...value, slot, hour: defaultHourForSlot(slot) }
                );
              }}
              className={cn("w-full", PERIOD_GROUP)}
            >
              {/* That day, at any time of it: no hour to pick
                  (request_availability_spec.md §9). */}
              <ToggleGroupItem value={ANY_PERIOD} className={PERIOD_ITEM}>
                {t("slot.any")}
              </ToggleGroupItem>
              {TIME_SLOTS.map((slot) => (
                <ToggleGroupItem key={slot} value={slot} className={PERIOD_ITEM}>
                  {t(`slot.${slot}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          {value.slot !== ANY_PERIOD && (
            <div>
              <Label htmlFor={`${side}-hour`}>{t("hourLabel")}</Label>
              <Select
                value={value.hour}
                onValueChange={(hour) => onChange({ ...value, hour })}
              >
                <SelectTrigger id={`${side}-hour`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {hourOptions(value.slot).map((hour) => (
                    <SelectItem key={hour} value={hour}>
                      {hour}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      ) : (
        <>
          {/* « Du » and « Au » side by side at every width: two dates fit a
              phone's half row (mobile_density_spec.md §9). */}
          <div className="grid grid-cols-2 gap-2 sm:max-w-sm sm:gap-3">
            <div className="min-w-0">
              <Label htmlFor={`${side}-from`}>{t("fromDateLabel")}</Label>
              <Input
                id={`${side}-from`}
                type="date"
                aria-required="true"
                min={minDate}
                value={value.date}
                onChange={(e) =>
                  onChange({ ...value, date: e.target.value })
                }
              />
            </div>
            <div className="min-w-0">
              <Label htmlFor={`${side}-until`}>{t("untilDateLabel")}</Label>
              <Input
                id={`${side}-until`}
                type="date"
                aria-required="true"
                min={value.date || minDate}
                value={value.dateUntil}
                onChange={(e) =>
                  onChange({ ...value, dateUntil: e.target.value })
                }
              />
            </div>
          </div>

          <WeekdayField
            side={side}
            value={value}
            onChange={(days) => onChange({ ...value, days })}
            error={daysError}
          />

          <PeriodField
            value={value.periods}
            onChange={(periods) => onChange({ ...value, periods })}
          />
        </>
      )}

      {hours && onHoursChange && (
        <div className={folded(details)}>
          <Label>{t("hoursLabel")}</Label>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:gap-3">
            <div>
              <Label htmlFor={`${side}-time-from`} className="text-xs font-normal text-muted-foreground">
                {t("hoursFrom")}
              </Label>
              <Input
                id={`${side}-time-from`}
                type="time"
                value={hours.from}
                onChange={(e) => onHoursChange({ ...hours, from: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor={`${side}-time-to`} className="text-xs font-normal text-muted-foreground">
                {t("hoursTo")}
              </Label>
              <Input
                id={`${side}-time-to`}
                type="time"
                value={hours.to}
                onChange={(e) => onHoursChange({ ...hours, to: e.target.value })}
              />
            </div>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{t("hoursHint")}</p>
          <FieldError message={hoursError} />
        </div>
      )}

      <FieldError message={error} />
      {children}
    </section>
  );
}

/**
 * Further precise pickup days, at the same time of day as the first (R14):
 * « le 12, le 14 ou le 20 ». One button at rest; each added day is a date box
 * with its own way out. Capped at `MAX_PICKUP_DATES` with the first.
 */
function MoreDatesField({
  side,
  value,
  minDate,
  onChange,
}: {
  side: "pickup" | "dropoff";
  value: EndpointTiming;
  minDate: string;
  onChange: (next: EndpointTiming) => void;
}) {
  const t = useTranslations("create.when");
  const more = value.moreDates ?? [];
  const set = (moreDates: string[]) => onChange({ ...value, moreDates });

  return (
    <div className="space-y-2">
      {more.map((day, index) => (
        <div key={index} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Label htmlFor={`${side}-more-date-${index}`}>
              {t("moreDateLabel", { number: index + 2 })}
            </Label>
            <Input
              id={`${side}-more-date-${index}`}
              type="date"
              min={minDate}
              value={day}
              onChange={(e) => set(more.map((d, i) => (i === index ? e.target.value : d)))}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("removeDate", { number: index + 2 })}
            onClick={() => set(more.filter((_, i) => i !== index))}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      ))}
      {more.length + 1 < MAX_PICKUP_DATES && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto gap-1 p-0 has-[>svg]:px-0"
          onClick={() => set([...more, ""])}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          {t("addDate")}
        </Button>
      )}
      {more.length > 0 && (
        <p className="text-xs text-muted-foreground">{t("moreDatesHint")}</p>
      )}
    </div>
  );
}

/**
 * Seven boxes, Monday first, all ticked by default — the client's own words
 * were "with checkbox already checked". A day that does not occur between
 * « Du » and « Au » is disabled but keeps its tick, so widening the range
 * brings back what was chosen.
 */
function WeekdayField({
  side,
  value,
  onChange,
  error,
}: {
  side: "pickup" | "dropoff";
  value: EndpointTiming;
  onChange: (days: IsoWeekday[]) => void;
  error?: string;
}) {
  const t = useTranslations("create.when");
  const labelId = useId();
  const inRange = weekdaysBetween(value.date, value.dateUntil);
  // An incomplete or inverted range leaves nothing to grey out against.
  const choosable = (day: IsoWeekday) =>
    inRange.length === 0 || inRange.includes(day);
  const someOutside = inRange.length > 0 && inRange.length < ISO_WEEKDAYS.length;

  const toggle = (day: IsoWeekday, checked: boolean) =>
    onChange(
      ISO_WEEKDAYS.filter((d) => (d === day ? checked : value.days.includes(d)))
    );

  return (
    // At least one day is an answer the schema asks for; all seven are given.
    <div role="group" aria-labelledby={labelId} data-required>
      <Label id={labelId}>{t("daysLabel")}</Label>
      {/* Seven columns on a phone, each day's box over its name; from `sm`
          the row of boxes and names it always was. */}
      <div className="mt-2 grid grid-cols-7 gap-1 sm:flex sm:flex-wrap sm:gap-x-4 sm:gap-y-2">
        {ISO_WEEKDAYS.map((day) => {
          const id = `${side}-day-${day}`;
          const disabled = !choosable(day);
          return (
            <div
              key={day}
              className={cn(
                "flex flex-col items-center gap-1 sm:flex-row sm:gap-1.5",
                disabled && "opacity-50"
              )}
            >
              <Checkbox
                id={id}
                checked={value.days.includes(day)}
                disabled={disabled}
                onCheckedChange={(checked) => toggle(day, checked === true)}
              />
              <Label
                htmlFor={id}
                className={cn("font-normal", !disabled && "cursor-pointer")}
              >
                {t(`weekdays.${day}`)}
              </Label>
            </div>
          );
        })}
      </div>
      {someOutside && (
        <p className="mt-1 text-xs text-muted-foreground">{t("daysOutOfRange")}</p>
      )}
      <FieldError message={error} />
    </div>
  );
}

/**
 * Several times of day at once — "not only one", as the client put it.
 * « N'importe quand » is all three, so it shows pressed exactly when all three
 * are chosen; `togglePeriods` (../timing.ts) holds the rules.
 */
function PeriodField({
  value,
  onChange,
}: {
  value: TimeSlot[];
  onChange: (periods: TimeSlot[]) => void;
}) {
  const t = useTranslations("create.when");
  const isAny = value.length === TIME_SLOTS.length;

  return (
    <div>
      <Label>{t("slotPreferenceLabel")}</Label>
      <ToggleGroup
        type="multiple"
        variant="outline"
        value={isAny ? [ANY_PERIOD] : value}
        onValueChange={(pressed) => onChange(togglePeriods(value, pressed))}
        className={cn("w-full", PERIOD_GROUP)}
      >
        <ToggleGroupItem value={ANY_PERIOD} className={PERIOD_ITEM}>
          {t("slot.any")}
        </ToggleGroupItem>
        {TIME_SLOTS.map((slot) => (
          <ToggleGroupItem key={slot} value={slot} className={PERIOD_ITEM}>
            {t(`slot.${slot}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="mt-1 text-xs text-muted-foreground">
        {t("slotPreferenceHint")}
      </p>
    </div>
  );
}
