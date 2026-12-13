import { MAX_PICKUP_DATES } from "@/lib/pickup-windows";
import {
  ISO_WEEKDAYS,
  TIME_SLOTS,
  SLOT_HOURS,
  isAvailabilityDay,
  isoWeekday,
  mergeSlots,
  parseDayString,
  toDayString,
  weekdaysBetween,
  type IsoWeekday,
  type TimeSlot,
} from "@/lib/availability-window";
import { earliestPickupFor } from "@/lib/listing-window";

/**
 * How a requester states when a job happens, translated into the four
 * `pickupFrom` / `pickupUntil` / `dropoffFrom` / `dropoffUntil` instants and
 * the `isFlexible` flag `jobFormSchema` and `createListingSchema` validate —
 * see `src/features/app/create/schemas.ts` — plus, for a flexible request, the
 * weekdays and times of day someone is there at each end
 * (docs/specs/request_availability_spec.md).
 *
 * `exact` names one instant per endpoint — a date, a time of day, and an hour
 * within it — and turns it into a one-hour arrival window, because the schema
 * requires `pickupFrom < pickupUntil` and a person does not think in windows
 * when they mean "9 o'clock". Or it names the day alone — « N'importe quand »
 * — and the window is that whole day, 06:00 to 22:00, still not flexible: the
 * day is fixed, the hour is the carrier's to propose
 * (request_availability_spec.md §9). `flexible` names a date range, the weekdays and
 * the times of day within it; `isFlexible: true` is what already tells
 * `offers.service.ts` a carrier may propose outside it altogether
 * (see `offersService.submitOffer`), so all of it is a preference, not a hard
 * boundary.
 */

// Flexible first, and the default below: the client asked for it on 8 Oct 2026
// (client_feedback_2026_10_spec.md §3) — most people moving a sofa have a
// week, not an hour.
export const TIMING_MODES = ["flexible", "exact"] as const;
export type TimingMode = (typeof TIMING_MODES)[number];

/** The toggle that stands for all three times of day. */
export const ANY_PERIOD = "any";

/** An exact day's time of day: one of the three, or the whole day. */
export type ExactSlot = TimeSlot | typeof ANY_PERIOD;

/** How wide the arrival window is around an exact time. */
export const EXACT_WINDOW_HOURS = 1;

/**
 * Room for the request to reach the server after the form decided: the form
 * re-derives the window at submit, so this only has to cover the round trip
 * and a modest clock difference.
 */
const SUBMIT_MARGIN_MS = 5 * 60 * 1000;

/**
 * Weekdays recur within seven days; one more covers the day already partly
 * gone. Enough to find the first or last allowed day of any range without
 * walking all of it.
 */
const DAY_SCAN_LIMIT = ISO_WEEKDAYS.length + 1;

export interface EndpointTiming {
  /** Exact mode: the day. Flexible mode: the range's start day. */
  date: string;
  /** Flexible mode only: the range's end day. */
  dateUntil: string;
  /** Exact mode only: the time of day `hour` sits in, or the whole day. */
  slot: ExactSlot;
  /**
   * Exact mode only: "HH:mm" within `slot`'s hours. Kept, unused, while
   * `slot` is the whole day.
   */
  hour: string;
  /** Flexible mode only: the times of day someone is there. All three = any time. */
  periods: TimeSlot[];
  /** Flexible mode only: the weekdays someone is there. All seven = every day. */
  days: IsoWeekday[];
  /**
   * Exact mode, pickup only: further precise days, at the same time of day
   * as `date` (R14, timing_per_end_spec.md §3). Absent or empty: one date.
   */
  moreDates?: string[];
}

export interface TimingState {
  /** The pickup's answer to « vos dates sont-elles fixes ? ». */
  mode: TimingMode;
  /**
   * The delivery's own answer (R12). Absent: it follows the pickup, as it
   * always did — so a state built before R12 means what it meant.
   */
  dropoffMode?: TimingMode;
  pickup: EndpointTiming;
  dropoff: EndpointTiming;
}

export const dropoffModeOf = (timing: TimingState): TimingMode =>
  timing.dropoffMode ?? timing.mode;

/**
 * The pickup's precise days, first to last: the main date and the further
 * ones, valid, de-duplicated, capped at `MAX_PICKUP_DATES`.
 */
export function pickupDates(endpoint: EndpointTiming): string[] {
  const days = [endpoint.date, ...(endpoint.moreDates ?? [])].filter(isAvailabilityDay);
  return [...new Set(days)].sort().slice(0, MAX_PICKUP_DATES);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DDTHH:mm" from a timestamp, in local time — what the schema wants. */
export function forInput(at: number): string {
  const d = new Date(at);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

function addHours(dateTimeLocal: string, hours: number): string {
  const d = new Date(dateTimeLocal);
  d.setHours(d.getHours() + hours);
  return forInput(d.getTime());
}

/** The first half-hour of a time-of-day, as the dropdown's default choice. */
export function defaultHourForSlot(slot: TimeSlot): string {
  return `${pad(SLOT_HOURS[slot].start)}:00`;
}

/** Half-hour choices inside a time-of-day, half-open at the end like `SLOT_HOURS`. */
export function hourOptions(slot: TimeSlot): string[] {
  const { start, end } = SLOT_HOURS[slot];
  const options: string[] = [];
  for (let h = start; h < end; h++) {
    options.push(`${pad(h)}:00`, `${pad(h)}:30`);
  }
  return options;
}

/**
 * The earliest pickup start the form can promise the server will accept for a
 * request published at `publishAt`: thirty minutes of bidding, the submit
 * margin, then up to the next half hour so the time reads like one a person
 * would pick (publication_timing_spec.md §3.2).
 */
export function firstUsablePickup(publishAt: Date): Date {
  const at = earliestPickupFor(publishAt).getTime() + SUBMIT_MARGIN_MS;
  const d = new Date(Math.ceil(at / 60_000) * 60_000);
  d.setMinutes(d.getMinutes() + ((30 - (d.getMinutes() % 30)) % 30));
  return d;
}

/** Times of day in their canonical order; none at all reads as any time. */
export function canonicalPeriods(periods: readonly TimeSlot[]): TimeSlot[] {
  const chosen = TIME_SLOTS.filter((period) => periods.includes(period));
  return chosen.length > 0 ? chosen : [...TIME_SLOTS];
}

/**
 * The times of day after a press on the « N'importe quand · Matin · Après-midi ·
 * Soir » toggles, given what they hold now and the values the toggle group
 * reports pressed (request_availability_spec.md §5). « N'importe quand » *is*
 * all three: pressing it from a narrower choice widens back to all three;
 * pressing a period from it narrows to that period; unpressing the last period
 * lands back on it.
 */
export function togglePeriods(
  current: readonly TimeSlot[],
  pressed: readonly string[]
): TimeSlot[] {
  const wasAny = current.length === TIME_SLOTS.length;
  if (!wasAny && pressed.includes(ANY_PERIOD)) return [...TIME_SLOTS];
  return canonicalPeriods(TIME_SLOTS.filter((period) => pressed.includes(period)));
}

const sortedDays = (days: readonly IsoWeekday[]): IsoWeekday[] =>
  ISO_WEEKDAYS.filter((day) => days.includes(day));

/**
 * The weekdays a flexible end stores: the ticked days its range can actually
 * hold. A day the range does not reach is disabled on screen and keeps its
 * tick only so that widening the range brings it back — it says nothing about
 * when anyone is there, so it must never reach a carrier as "suits the client".
 * Every reachable day ticked is no restriction at all: the full set, and no
 * line under the window. None ticked is kept as typed for the schema's
 * `noAllowedDay` to report (request_availability_spec.md §4).
 */
function storedDays(endpoint: EndpointTiming): IsoWeekday[] {
  const reachable = weekdaysBetween(endpoint.date, endpoint.dateUntil);
  const chosen = reachable.filter((day) => endpoint.days.includes(day));
  if (chosen.length === 0) return sortedDays(endpoint.days);
  return chosen.length === reachable.length ? [...ISO_WEEKDAYS] : chosen;
}

interface Interval {
  start: Date;
  end: Date;
}

function localAt(day: string, hour: number): Date {
  const d = parseDayString(day);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export function addDays(day: string, n: number): string {
  const d = parseDayString(day);
  d.setDate(d.getDate() + n);
  return toDayString(d);
}

/** One day's chosen times of day, merged where they touch (06–18, not 06–12 + 12–18). */
function dayIntervals(day: string, periods: readonly TimeSlot[]): Interval[] {
  return mergeSlots(periods).map((range) => ({
    start: localAt(day, range.start),
    end: localAt(day, range.end),
  }));
}

const isAllowedDay = (endpoint: EndpointTiming, day: string) =>
  endpoint.days.includes(isoWeekday(parseDayString(day)));

/**
 * The first allowed (day, time of day) interval that ends after `notBefore`,
 * scanning forward from the later of the range's start and `notBefore`'s own
 * day. `null` when the range holds none.
 */
function firstInterval(
  endpoint: EndpointTiming,
  notBefore: Date | null
): Interval | null {
  let day = endpoint.date;
  if (notBefore && toDayString(notBefore) > day) day = toDayString(notBefore);

  for (let i = 0; i < DAY_SCAN_LIMIT && day <= endpoint.dateUntil; i++) {
    if (isAllowedDay(endpoint, day)) {
      const match = dayIntervals(day, endpoint.periods).find(
        (interval) => !notBefore || interval.end > notBefore
      );
      if (match) return match;
    }
    day = addDays(day, 1);
  }
  return null;
}

/** The last allowed interval, scanning back from the range's end. */
function lastInterval(endpoint: EndpointTiming): Interval | null {
  let day = endpoint.dateUntil;
  for (let i = 0; i < DAY_SCAN_LIMIT && day >= endpoint.date; i++) {
    if (isAllowedDay(endpoint, day)) {
      const intervals = dayIntervals(day, endpoint.periods);
      return intervals[intervals.length - 1];
    }
    day = addDays(day, -1);
  }
  return null;
}

interface ResolvedEndpoint {
  from: string;
  until: string;
  /** The start moved past slots that are already gone or too close. */
  clamped: boolean;
}

/**
 * A flexible end as one window: from the first allowed slot still usable after
 * `notBefore` to the end of the last allowed slot (request_availability_spec.md
 * §4). When nothing usable is left, or no allowed weekday falls in the range,
 * the window is kept as typed so the schema or the publication check can say
 * so, rather than one being invented.
 */
function resolveFlexible(
  endpoint: EndpointTiming,
  notBefore: Date | null
): ResolvedEndpoint {
  if (!isAvailabilityDay(endpoint.date) || !isAvailabilityDay(endpoint.dateUntil)) {
    return { from: "", until: "", clamped: false };
  }

  const scoped = { ...endpoint, periods: canonicalPeriods(endpoint.periods) };
  const first = firstInterval(scoped, null);
  const last = lastInterval(scoped);

  if (!first || !last) {
    const periods = scoped.periods;
    return {
      from: forInput(localAt(endpoint.date, SLOT_HOURS[periods[0]].start).getTime()),
      until: forInput(
        localAt(endpoint.dateUntil, SLOT_HOURS[periods[periods.length - 1]].end).getTime()
      ),
      clamped: false,
    };
  }

  const usable = notBefore ? firstInterval(scoped, notBefore) : first;
  if (!usable) {
    return {
      from: forInput(first.start.getTime()),
      until: forInput(last.end.getTime()),
      clamped: false,
    };
  }

  const start = notBefore && usable.start < notBefore ? notBefore : usable.start;
  return {
    from: forInput(start.getTime()),
    until: forInput(last.end.getTime()),
    clamped: start > first.start,
  };
}

/**
 * « N'importe quand » on an exact day: the window one flexible day with every
 * time of day gives, 06:00 to 22:00 (request_availability_spec.md §9). Like a
 * flexible start, it never begins before `notBefore` while part of the day is
 * still ahead of it — today's whole day, at ten, is ten to 22:00, not a window
 * that opened at six. A day `notBefore` has left behind is kept as typed, for
 * the schema or the publication check to say so.
 */
function resolveWholeDay(day: string, notBefore: Date | null): ResolvedEndpoint {
  const [whole] = dayIntervals(day, TIME_SLOTS);
  const clamped =
    notBefore !== null && notBefore > whole.start && notBefore < whole.end;
  return {
    from: forInput((clamped ? notBefore : whole.start).getTime()),
    until: forInput(whole.end.getTime()),
    clamped,
  };
}

function resolveExact(
  endpoint: EndpointTiming,
  notBefore: Date | null
): ResolvedEndpoint {
  if (!isAvailabilityDay(endpoint.date)) return { from: "", until: "", clamped: false };
  if (endpoint.slot === ANY_PERIOD) return resolveWholeDay(endpoint.date, notBefore);
  const from = `${endpoint.date}T${endpoint.hour}`;
  return { from, until: addHours(from, EXACT_WINDOW_HOURS), clamped: false };
}

/**
 * The four dates, the flag and the four availability sets the form's fields
 * hold, plus — for the hint under « Enlèvement » — the derived start when it
 * is later than the range's own first slot.
 *
 * `now` matters in flexible mode, and for an exact day taken whole: a range
 * that starts today starts at the first slot still usable, never at one
 * already gone. An exact hour is posted as chosen. The form calls this on
 * every change and again at submit, so a page left open does not post a start
 * that has since become too soon.
 */
export function resolveTimingWindows(timing: TimingState, now = new Date()) {
  const pickupExact = timing.mode === "exact";
  const dropoffExact = dropoffModeOf(timing) === "exact";
  const notBefore = firstUsablePickup(now);

  // Several precise dates are several windows; the pair the schema validates
  // is their envelope, first start to last end (`pickup-windows.ts`).
  let pickup: ResolvedEndpoint;
  let pickupWindows: { from: string; until: string }[] = [];
  if (pickupExact) {
    const each = pickupDates(timing.pickup).map((date) =>
      resolveExact({ ...timing.pickup, date }, notBefore)
    );
    if (each.length > 1 && each.every((window) => window.from !== "")) {
      pickup = {
        from: each[0].from,
        until: each[each.length - 1].until,
        clamped: each[0].clamped,
      };
      pickupWindows = each.map(({ from, until }) => ({ from, until }));
    } else {
      pickup = resolveExact(timing.pickup, notBefore);
    }
  } else {
    pickup = resolveFlexible(timing.pickup, notBefore);
  }

  // A delivery cannot start before the pickup does, whichever way each end
  // answered (R12).
  const pickupStart = pickup.from ? new Date(pickup.from) : null;
  const dropoff = dropoffExact
    ? resolveExact(timing.dropoff, pickupStart)
    : resolveFlexible(timing.dropoff, pickupStart);

  return {
    pickupFrom: pickup.from,
    pickupUntil: pickup.until,
    dropoffFrom: dropoff.from,
    dropoffUntil: dropoff.until,
    isFlexible: !pickupExact,
    dropoffIsFlexible: !dropoffExact,
    pickupWindows,
    // Weekdays and times of day narrow a flexible end only; an exact one
    // names its own hour and keeps the full sets.
    pickupDays: pickupExact ? [...ISO_WEEKDAYS] : storedDays(timing.pickup),
    pickupPeriods: pickupExact ? [...TIME_SLOTS] : canonicalPeriods(timing.pickup.periods),
    dropoffDays: dropoffExact ? [...ISO_WEEKDAYS] : storedDays(timing.dropoff),
    dropoffPeriods: dropoffExact
      ? [...TIME_SLOTS]
      : canonicalPeriods(timing.dropoff.periods),
    pickupClampedFrom: pickup.clamped ? pickup.from : null,
  };
}

export type ResolvedTiming = ReturnType<typeof resolveTimingWindows>;

/** The values `resolveTimingWindows` hands the form, without the display-only hint. */
export function timingFieldValues(resolved: ResolvedTiming) {
  const { pickupClampedFrom: _hint, ...values } = resolved;
  return values;
}

/** One end on one day, every weekday and time of day allowed. */
export function defaultEndpointTiming(date: string): EndpointTiming {
  const slot: TimeSlot = "morning";
  return {
    date,
    dateUntil: date,
    slot,
    hour: defaultHourForSlot(slot),
    periods: [...TIME_SLOTS],
    days: [...ISO_WEEKDAYS],
  };
}

/** How long a flexible pickup window is by default, in days past its start. */
export const DEFAULT_PICKUP_WINDOW_DAYS = 15;

/**
 * Sensible defaults (client feedback of December): a flexible pickup from
 * today to fifteen days on, the delivery a day behind it at both ends.
 *
 * The delivery follows the pickup's window rather than a one-day range of its
 * own: a flexible direct request takes bids until six hours before its pickup
 * window *ends* (`biddingRunsUntil`, CLAUDE.md gotcha 21), and a delivery
 * window closing before the pickup one does would be a request nobody can
 * meet. « Du » = today is not a promise of today: `resolveFlexible` starts the
 * window at the first usable slot (a late evening rolls to the next morning),
 * so the pristine form always publishes.
 */
export function defaultTimingState(now: Date = new Date()): TimingState {
  const today = toDayString(now);
  const pickup = defaultEndpointTiming(today);
  const dropoff = defaultEndpointTiming(addDays(today, 1));

  return {
    mode: "flexible",
    pickup: { ...pickup, dateUntil: addDays(today, DEFAULT_PICKUP_WINDOW_DAYS) },
    dropoff: { ...dropoff, dateUntil: addDays(today, DEFAULT_PICKUP_WINDOW_DAYS + 1) },
  };
}

/**
 * The one-day shape a date carried from the landing page starts from: that
 * day as a one-day range, the delivery the day after. Not the default's
 * fifteen-day window, which nobody asked for there.
 */
export function oneDayTimingState(now: Date = new Date()): TimingState {
  const today = toDayString(now);
  return {
    mode: "flexible",
    pickup: defaultEndpointTiming(today),
    dropoff: defaultEndpointTiming(addDays(today, 1)),
  };
}

/** The slot a time of day falls in, or `null` outside 06:00-22:00. */
function slotAt(hour: number): TimeSlot | null {
  return TIME_SLOTS.find((slot) => hour >= SLOT_HOURS[slot].start && hour < SLOT_HOURS[slot].end) ?? null;
}

/** The day whose morning is the next one to start after `at`. */
function nextMorning(at: Date): string {
  const day = toDayString(at);
  return at.getHours() < SLOT_HOURS.morning.start ? day : addDays(day, 1);
}

/**
 * The When step after a press on the mode toggle. Going to « Date précise »
 * gives the pickup the first moment the form can promise (today's next free
 * half hour, or the next morning at night) when what the shared fields hold —
 * a day plus the morning's first hour — is already gone, so the notice about a
 * time in the past or too close does not greet someone who has typed nothing.
 * A delivery that would then fall before the pickup moves to the day after.
 * Nothing the requester chose is touched: only a moment already behind the
 * clock moves, and « Du » / « Au » stay what they were except to stay ordered.
 */
export function switchTimingMode(
  timing: TimingState,
  mode: TimingMode,
  now: Date = new Date()
): TimingState {
  if (mode === timing.mode) return timing;
  if (mode === "flexible") return { ...timing, mode };

  const first = firstUsablePickup(now);
  const stamp = (endpoint: EndpointTiming) => `${endpoint.date}T${endpoint.hour}`;
  let { pickup, dropoff } = timing;

  if (
    pickup.slot !== ANY_PERIOD &&
    isAvailabilityDay(pickup.date) &&
    stamp(pickup) < forInput(first.getTime())
  ) {
    const slot = slotAt(first.getHours());
    // Outside 06:00-22:00 there is no hour to offer: the next morning's first.
    const day = slot ? toDayString(first) : nextMorning(first);
    const fallback: TimeSlot = "morning";
    pickup = {
      ...pickup,
      date: day,
      dateUntil: pickup.dateUntil < day ? day : pickup.dateUntil,
      slot: slot ?? fallback,
      hour: slot
        ? `${pad(first.getHours())}:${pad(first.getMinutes())}`
        : defaultHourForSlot(fallback),
    };
  }

  dropoff = dropoffNotBefore(pickup, dropoff);

  return { ...timing, mode, pickup, dropoff };
}

/**
 * A precise delivery that would fall before its pickup, moved as little as
 * possible. It used to jump to the next day whatever the case, so a same-day
 * delivery silently became tomorrow's the moment « Date précise » was pressed
 * (client_answers_2026_12_13_spec.md §2.3). Now: an earlier day comes up to
 * the pickup's day, and an hour that is already behind the pickup's becomes
 * « N'importe quand » that day, which the resolver starts after the pickup.
 * Only a pickup in the evening, with no day left after it, moves to tomorrow.
 */
function dropoffNotBefore(pickup: EndpointTiming, dropoff: EndpointTiming): EndpointTiming {
  const stamp = (endpoint: EndpointTiming) => `${endpoint.date}T${endpoint.hour}`;
  const wholeDay = dropoff.slot === ANY_PERIOD;
  const before = wholeDay ? dropoff.date < pickup.date : stamp(dropoff) < stamp(pickup);
  if (!before) return dropoff;

  const onDay = (date: string): EndpointTiming => ({
    ...dropoff,
    date,
    dateUntil: dropoff.dateUntil < date ? date : dropoff.dateUntil,
  });
  const pickupIsEvening = pickup.slot !== ANY_PERIOD && pickup.hour >= `${pad(SLOT_HOURS.evening.start)}:00`;
  if (pickupIsEvening) return onDay(addDays(pickup.date, 1));
  return { ...onDay(pickup.date), slot: ANY_PERIOD };
}

/**
 * The When step after a press on the delivery's own toggle (R12). Going to
 * « Date précise » keeps the delivery on or after the pickup's day; nothing
 * else the requester chose is touched.
 */
export function switchDropoffMode(timing: TimingState, mode: TimingMode): TimingState {
  if (mode === dropoffModeOf(timing)) return timing;
  let { dropoff } = timing;
  if (mode === "exact" && isAvailabilityDay(timing.pickup.date) && dropoff.date < timing.pickup.date) {
    const next = addDays(timing.pickup.date, 1);
    dropoff = { ...dropoff, date: next, dateUntil: dropoff.dateUntil < next ? next : dropoff.dateUntil };
  }
  return { ...timing, dropoffMode: mode, dropoff };
}

export { ISO_WEEKDAYS, TIME_SLOTS, type IsoWeekday, type TimeSlot };
