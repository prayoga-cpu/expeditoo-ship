import { describe, expect, it } from "vitest";

import { publicationProblem } from "@/lib/listing-window";
import { offerablePeriods } from "@/lib/offer-slots";
import {
  ANY_PERIOD,
  ISO_WEEKDAYS,
  TIME_SLOTS,
  TIMING_MODES,
  defaultTimingState,
  firstUsablePickup,
  forInput,
  oneDayTimingState,
  resolveTimingWindows,
  switchTimingMode,
  togglePeriods,
  type EndpointTiming,
  type TimeSlot,
  type TimingState,
} from "../timing";

/**
 * The When step's answer turned into the window the schema validates
 * (request_availability_spec.md §4). Dates are built with local constructors,
 * so these hold in any timezone the suite runs in. 2030-01-02 is a Wednesday.
 */

const endpoint = (over: Partial<EndpointTiming> = {}): EndpointTiming => ({
  date: "2030-01-02",
  dateUntil: "2030-01-02",
  slot: "morning",
  hour: "09:00",
  periods: [...TIME_SLOTS],
  days: [...ISO_WEEKDAYS],
  ...over,
});

const flexible = (
  pickup: Partial<EndpointTiming>,
  dropoff: Partial<EndpointTiming> = { date: "2030-01-09", dateUntil: "2030-01-10" }
): TimingState => ({
  mode: "flexible",
  pickup: endpoint(pickup),
  dropoff: endpoint(dropoff),
});

const local = (day: number, hour: number, minute = 0, month = 1, year = 2030) =>
  forInput(new Date(year, month - 1, day, hour, minute).getTime());

/** The day before everything here: nothing is clamped. */
const EARLY = new Date(2029, 11, 30, 8, 0);
/** The afternoon the client tested, transposed. */
const AFTERNOON = new Date(2030, 0, 2, 13, 47);

describe("resolveTimingWindows — exact", () => {
  it("is one hour from the chosen time, with full sets", () => {
    const resolved = resolveTimingWindows(
      {
        mode: "exact",
        pickup: endpoint(),
        dropoff: endpoint({ date: "2030-01-03", hour: "14:30" }),
      },
      AFTERNOON
    );

    expect(resolved).toMatchObject({
      pickupFrom: "2030-01-02T09:00",
      pickupUntil: "2030-01-02T10:00",
      dropoffFrom: "2030-01-03T14:30",
      dropoffUntil: "2030-01-03T15:30",
      isFlexible: false,
      pickupDays: [...ISO_WEEKDAYS],
      pickupPeriods: [...TIME_SLOTS],
      pickupClampedFrom: null,
    });
  });

  it("ignores weekdays and times of day left over from flexible mode", () => {
    const resolved = resolveTimingWindows(
      { mode: "exact", pickup: endpoint({ days: [1], periods: ["evening"] }), dropoff: endpoint() },
      EARLY
    );

    expect(resolved.pickupDays).toEqual([...ISO_WEEKDAYS]);
    expect(resolved.pickupPeriods).toEqual([...TIME_SLOTS]);
  });

  it("is never clamped, even in the past — the publication check says so", () => {
    const resolved = resolveTimingWindows(
      { mode: "exact", pickup: endpoint({ hour: "09:00" }), dropoff: endpoint() },
      AFTERNOON
    );

    expect(resolved.pickupFrom).toBe("2030-01-02T09:00");
  });
});

describe("resolveTimingWindows — exact, « N'importe quand »", () => {
  const anyDay = (pickup: Partial<EndpointTiming> = {}, dropoff: Partial<EndpointTiming> = {}): TimingState => ({
    mode: "exact",
    pickup: endpoint({ slot: ANY_PERIOD, ...pickup }),
    dropoff: endpoint({ date: "2030-01-03", slot: ANY_PERIOD, ...dropoff }),
  });

  it("is that whole day, 06:00 to 22:00, and still not flexible", () => {
    const resolved = resolveTimingWindows(anyDay(), EARLY);

    expect(resolved).toMatchObject({
      pickupFrom: local(2, 6),
      pickupUntil: local(2, 22),
      dropoffFrom: local(3, 6),
      dropoffUntil: local(3, 22),
      isFlexible: false,
      pickupDays: [...ISO_WEEKDAYS],
      pickupPeriods: [...TIME_SLOTS],
      pickupClampedFrom: null,
    });
  });

  it("is the window one flexible day with every time of day gives", () => {
    const exact = resolveTimingWindows(anyDay(), EARLY);
    const flex = resolveTimingWindows(flexible({}, { date: "2030-01-03", dateUntil: "2030-01-03" }), EARLY);

    expect([exact.pickupFrom, exact.pickupUntil, exact.dropoffFrom, exact.dropoffUntil]).toEqual([
      flex.pickupFrom,
      flex.pickupUntil,
      flex.dropoffFrom,
      flex.dropoffUntil,
    ]);
  });

  it("ignores the hour left over from a time of day", () => {
    const resolved = resolveTimingWindows(anyDay({ hour: "19:30" }), EARLY);

    expect(resolved.pickupFrom).toBe(local(2, 6));
  });

  it("starts today's whole day at the first usable moment, and says so", () => {
    const resolved = resolveTimingWindows(anyDay(), AFTERNOON);

    const start = forInput(firstUsablePickup(AFTERNOON).getTime());
    expect(resolved.pickupFrom).toBe(start);
    expect(resolved.pickupUntil).toBe(local(2, 22));
    expect(resolved.pickupClampedFrom).toBe(start);
  });

  it("keeps a day already over as typed, for the publication check to say", () => {
    const resolved = resolveTimingWindows(anyDay(), new Date(2030, 0, 2, 22, 30));

    expect(resolved.pickupFrom).toBe(local(2, 6));
    expect(resolved.pickupClampedFrom).toBeNull();
  });

  it("never starts a same-day delivery before the pickup", () => {
    const resolved = resolveTimingWindows(
      {
        mode: "exact",
        pickup: endpoint({ slot: "afternoon", hour: "14:00" }),
        dropoff: endpoint({ slot: ANY_PERIOD }),
      },
      EARLY
    );

    expect(resolved.dropoffFrom).toBe(local(2, 14));
    expect(resolved.dropoffUntil).toBe(local(2, 22));
  });

  it("lets a carrier offer any time of that day, and no other day", () => {
    // `submitOffer` refuses a slot outside a non-flexible window whole
    // (`PICKUP_OUTSIDE_WINDOW`); the offer form asks the same question first.
    const resolved = resolveTimingWindows(anyDay(), EARLY);
    const window = {
      from: new Date(resolved.pickupFrom),
      until: new Date(resolved.pickupUntil),
      isFlexible: false,
    };
    const tz = window.from.getTimezoneOffset();

    expect(offerablePeriods("2030-01-02", window, EARLY, tz)).toEqual([...TIME_SLOTS]);
    expect(offerablePeriods("2030-01-01", window, EARLY, tz)).toEqual([]);
    expect(offerablePeriods("2030-01-03", window, EARLY, tz)).toEqual([]);
  });

  it("offers a carrier more than an exact hour does: 09:00 is the morning only", () => {
    const resolved = resolveTimingWindows(anyDay({ slot: "morning", hour: "09:00" }), EARLY);
    const window = {
      from: new Date(resolved.pickupFrom),
      until: new Date(resolved.pickupUntil),
      isFlexible: false,
    };

    expect(
      offerablePeriods("2030-01-02", window, EARLY, window.from.getTimezoneOffset())
    ).toEqual(["morning"]);
  });

  it("mixes with an exact hour at the other end", () => {
    const resolved = resolveTimingWindows(
      anyDay({}, { slot: "morning", hour: "10:30" }),
      EARLY
    );

    expect(resolved.pickupUntil).toBe(local(2, 22));
    expect(resolved.dropoffFrom).toBe(local(3, 10, 30));
    expect(resolved.dropoffUntil).toBe(local(3, 11, 30));
  });
});

describe("resolveTimingWindows — flexible", () => {
  it("reads « N'importe quand » as 06:00 to 22:00", () => {
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-03" }),
      EARLY
    );

    expect(resolved.pickupFrom).toBe(local(2, 6));
    expect(resolved.pickupUntil).toBe(local(3, 22));
    expect(resolved.isFlexible).toBe(true);
  });

  it.each<[TimeSlot[], number, number]>([
    [["morning", "evening"], 6, 22],
    [["afternoon"], 12, 18],
    [["afternoon", "evening"], 12, 22],
    [["morning", "afternoon"], 6, 18],
  ])("starts at the earliest and ends at the latest of %j", (periods, start, end) => {
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-03", periods }),
      EARLY
    );

    expect(resolved.pickupFrom).toBe(local(2, start));
    expect(resolved.pickupUntil).toBe(local(3, end));
    expect(resolved.pickupPeriods).toEqual(TIME_SLOTS.filter((p) => periods.includes(p)));
  });

  it("moves both ends to the ticked weekdays", () => {
    // Wednesday 2 → Sunday 6, only Thursday and Friday ticked.
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-06", days: [5, 4] }),
      EARLY
    );

    expect(resolved.pickupFrom).toBe(local(3, 6));
    expect(resolved.pickupUntil).toBe(local(4, 22));
    expect(resolved.pickupDays).toEqual([4, 5]);
  });

  it("skips today's slots that have passed", () => {
    // The client's report: flexible, from today to tomorrow, mornings only,
    // pressed at 13:47. Today's morning is gone.
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-03", periods: ["morning"] }),
      AFTERNOON
    );

    expect(resolved.pickupFrom).toBe(local(3, 6));
    expect(resolved.pickupUntil).toBe(local(3, 12));
    expect(resolved.pickupClampedFrom).toBe(local(3, 6));
  });

  it("matches the client's own dates", () => {
    // Du 02/10/2026 au 03/10/2026, Matin, at 13:47 on the 2nd.
    const resolved = resolveTimingWindows(
      {
        mode: "flexible",
        pickup: endpoint({ date: "2026-10-02", dateUntil: "2026-10-03", periods: ["morning"] }),
        dropoff: endpoint({ date: "2026-10-04", dateUntil: "2026-10-04" }),
      },
      new Date(2026, 9, 2, 13, 47)
    );

    expect(resolved.pickupFrom).toBe(local(3, 6, 0, 10, 2026));
    expect(resolved.dropoffFrom).toBe(local(4, 6, 0, 10, 2026));
  });

  it("starts a slot already under way half an hour past now plus the margin", () => {
    // 13:47 + 30 min of bidding + 5 min of margin = 14:22, rounded up.
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-03" }),
      AFTERNOON
    );

    expect(resolved.pickupFrom).toBe(local(2, 14, 30));
    expect(resolved.pickupUntil).toBe(local(3, 22));
    expect(resolved.pickupClampedFrom).toBe(local(2, 14, 30));
  });

  it("does not clamp a range that starts later", () => {
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-04", dateUntil: "2030-01-05" }),
      AFTERNOON
    );

    expect(resolved.pickupFrom).toBe(local(4, 6));
    expect(resolved.pickupClampedFrom).toBeNull();
  });

  it("never starts a delivery before the pickup", () => {
    // Pickup clamped to 14:30 today; delivery any time from today.
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2030-01-03" }, { date: "2030-01-02", dateUntil: "2030-01-04" }),
      AFTERNOON
    );

    expect(resolved.dropoffFrom).toBe(resolved.pickupFrom);
    expect(resolved.dropoffUntil).toBe(local(4, 22));
  });

  it("moves a delivery to its next slot after the pickup", () => {
    // Pickup in the evening; delivery mornings only → the next morning.
    const resolved = resolveTimingWindows(
      flexible(
        { periods: ["evening"] },
        { date: "2030-01-02", dateUntil: "2030-01-03", periods: ["morning"] }
      ),
      EARLY
    );

    expect(resolved.pickupFrom).toBe(local(2, 18));
    expect(resolved.dropoffFrom).toBe(local(3, 6));
  });

  it("keeps the range as typed when no ticked weekday falls in it", () => {
    // Saturday 5 → Sunday 6 with only weekdays ticked: the schema says so.
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-05", dateUntil: "2030-01-06", days: [1, 2, 3, 4, 5] }),
      EARLY
    );

    expect(resolved.pickupFrom).toBe(local(5, 6));
    expect(resolved.pickupUntil).toBe(local(6, 22));
    expect(resolved.pickupClampedFrom).toBeNull();
  });

  it("keeps the range as typed when nothing in it is still usable", () => {
    // Today only, at 23:00: the publication check reports it as passed.
    const resolved = resolveTimingWindows(flexible({}), new Date(2030, 0, 2, 23, 0));

    expect(resolved.pickupFrom).toBe(local(2, 6));
    expect(resolved.pickupUntil).toBe(local(2, 22));
    expect(resolved.pickupClampedFrom).toBeNull();
  });

  it("leaves the instants blank when a date is missing", () => {
    const resolved = resolveTimingWindows(flexible({ dateUntil: "" }), EARLY);

    expect(resolved.pickupFrom).toBe("");
    expect(resolved.pickupUntil).toBe("");
  });

  it("finds the ends of a long range without walking all of it", () => {
    const resolved = resolveTimingWindows(
      flexible({ dateUntil: "2031-01-02", days: [7] }, { date: "2031-01-10", dateUntil: "2031-01-12" }),
      EARLY
    );

    // The first Sunday after Wednesday 2 January 2030, and the last on or
    // before Thursday 2 January 2031.
    expect(resolved.pickupFrom).toBe(local(6, 6));
    expect(resolved.pickupUntil).toBe(local(29, 22, 0, 12, 2030));
  });
});

describe("firstUsablePickup", () => {
  it.each([
    [new Date(2030, 0, 2, 13, 47), local(2, 14, 30)],
    // Exactly on a half hour stays on it.
    [new Date(2030, 0, 2, 13, 55), local(2, 14, 30)],
    // Any second past it moves to the next.
    [new Date(2030, 0, 2, 13, 55, 30), local(2, 15, 0)],
  ])("from %s is %s", (now, expected) => {
    expect(forInput(firstUsablePickup(now).getTime())).toBe(expected);
  });
});

describe("togglePeriods", () => {
  const ALL = [...TIME_SLOTS];

  it.each<[string, TimeSlot[], string[], TimeSlot[]]>([
    ["narrows « N'importe quand » to the period pressed", ALL, [ANY_PERIOD, "morning"], ["morning"]],
    ["adds a second period", ["morning"], ["morning", "afternoon"], ["morning", "afternoon"]],
    ["lands back on « N'importe quand » at the third", ["morning", "afternoon"], ["morning", "afternoon", "evening"], ALL],
    ["widens back to all three from « N'importe quand »", ["morning"], ["morning", ANY_PERIOD], ALL],
    ["falls back to all three when the last period is unpressed", ["morning"], [], ALL],
    ["cannot unpress « N'importe quand » into nothing", ALL, [], ALL],
    ["removes a pressed period", ["morning", "evening"], ["evening"], ["evening"]],
  ])("%s", (_, current, pressed, expected) => {
    expect(togglePeriods(current, pressed)).toEqual(expected);
  });
});

// request_availability_spec.md §4 — what reaches a carrier
describe("resolveTimingWindows — the weekdays stored", () => {
  // 2030-01-07 is a Monday.
  it("keeps only the ticked days the range can hold", () => {
    // Monday → Tuesday, Tuesday unticked; Wednesday–Sunday are greyed out but
    // still ticked on screen.
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-07", dateUntil: "2030-01-08", days: [1, 3, 4, 5, 6, 7] }),
      EARLY
    );

    expect(resolved.pickupDays).toEqual([1]);
  });

  it("stores no restriction when every day in the range is ticked", () => {
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-07", dateUntil: "2030-01-08", days: [1, 2] }),
      EARLY
    );

    expect(resolved.pickupDays).toEqual([...ISO_WEEKDAYS]);
  });

  it("keeps a week-long choice as it is", () => {
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-07", dateUntil: "2030-01-20", days: [1, 2, 4, 5, 6, 7] }),
      EARLY
    );

    expect(resolved.pickupDays).toEqual([1, 2, 4, 5, 6, 7]);
  });

  it("keeps the ticks as typed when none falls in the range, for the schema to say", () => {
    const resolved = resolveTimingWindows(
      flexible({ date: "2030-01-12", dateUntil: "2030-01-13", days: [1, 2, 3, 4, 5] }),
      EARLY
    );

    expect(resolved.pickupDays).toEqual([1, 2, 3, 4, 5]);
  });
});

// client_feedback_2026_10_spec.md §3 — « Flexible » first, and selected.
describe("the When step's modes", () => {
  it("offers Flexible first", () => {
    expect(TIMING_MODES).toEqual(["flexible", "exact"]);
  });

  it("starts a new request in Flexible", () => {
    expect(defaultTimingState().mode).toBe("flexible");
  });
});

// Client feedback of December (R9, R10): a pickup from today to fifteen days on.
describe("the When step's defaults", () => {
  const NOON = new Date(2030, 0, 2, 12, 0);
  const LATE = new Date(2030, 0, 2, 23, 50);

  it("starts the pickup today and ends it fifteen days later", () => {
    const { pickup } = defaultTimingState(NOON);

    expect(pickup).toMatchObject({ date: "2030-01-02", dateUntil: "2030-01-17" });
  });

  it("never lets the delivery end before the pickup does", () => {
    const { dropoff } = defaultTimingState(NOON);

    expect(dropoff).toMatchObject({ date: "2030-01-03", dateUntil: "2030-01-18" });
  });

  it("crosses a month's end", () => {
    const { pickup, dropoff } = defaultTimingState(new Date(2030, 0, 25, 12, 0));

    expect(pickup.dateUntil).toBe("2030-02-09");
    expect(dropoff).toMatchObject({ date: "2030-01-26", dateUntil: "2030-02-10" });
  });

  it("keeps every weekday and time of day, in Flexible", () => {
    const state = defaultTimingState(NOON);

    expect(state.mode).toBe("flexible");
    expect(state.pickup.periods).toEqual([...TIME_SLOTS]);
    expect(state.pickup.days).toEqual([...ISO_WEEKDAYS]);
  });

  it("starts the window at the first usable slot of today, and publishes", () => {
    const resolved = resolveTimingWindows(defaultTimingState(NOON), NOON);

    expect(resolved.pickupFrom).toBe(local(2, 13));
    expect(resolved.pickupUntil).toBe(local(17, 22));
    expect(publicationProblem(new Date(resolved.pickupFrom), NOON, NOON)).toBeNull();
  });

  it("does not turn today into a past date late in the evening", () => {
    const resolved = resolveTimingWindows(defaultTimingState(LATE), LATE);

    // 23:50 + 35 min is past the day's last slot: the window opens next morning.
    expect(resolved.pickupFrom).toBe(local(3, 6));
    expect(new Date(resolved.pickupFrom).getTime()).toBeGreaterThan(LATE.getTime());
    expect(publicationProblem(new Date(resolved.pickupFrom), LATE, LATE)).toBeNull();
    expect(resolved.dropoffFrom >= resolved.pickupFrom).toBe(true);
    expect(resolved.dropoffUntil > resolved.pickupUntil).toBe(true);
  });

  it("keeps the landing page's date as one day", () => {
    const state = oneDayTimingState(NOON);

    expect(state.pickup).toMatchObject({ date: "2030-01-02", dateUntil: "2030-01-02" });
    expect(state.dropoff).toMatchObject({ date: "2030-01-03", dateUntil: "2030-01-03" });
  });
});

describe("switching to « Date précise »", () => {
  const NOON = new Date(2030, 0, 2, 12, 0);

  it("moves a morning already gone to the first usable half hour today", () => {
    const next = switchTimingMode(defaultTimingState(NOON), "exact", NOON);
    const resolved = resolveTimingWindows(next, NOON);

    expect(next.mode).toBe("exact");
    expect(next.pickup).toMatchObject({ date: "2030-01-02", slot: "afternoon", hour: "13:00" });
    expect(publicationProblem(new Date(resolved.pickupFrom), NOON, NOON)).toBeNull();
    expect(resolved.dropoffFrom >= resolved.pickupFrom).toBe(true);
  });

  it("goes to the next morning when no slot is left today", () => {
    const late = new Date(2030, 0, 2, 23, 50);
    const next = switchTimingMode(defaultTimingState(late), "exact", late);

    expect(next.pickup).toMatchObject({ date: "2030-01-03", slot: "morning", hour: "06:00" });
    const resolved = resolveTimingWindows(next, late);
    expect(publicationProblem(new Date(resolved.pickupFrom), late, late)).toBeNull();
  });

  it("keeps the morning when it is still ahead", () => {
    const early = new Date(2030, 0, 2, 4, 0);
    const state = defaultTimingState(early);

    expect(switchTimingMode(state, "exact", early).pickup).toEqual(state.pickup);
  });

  // client_answers_2026_12_13_spec.md §2.3 — a same-day delivery used to jump to tomorrow.
  it("keeps a same-day delivery on the pickup's day", () => {
    const state = flexible(
      { date: "2030-01-10", dateUntil: "2030-01-10", slot: "afternoon", hour: "13:00" },
      { date: "2030-01-10", dateUntil: "2030-01-10", slot: "morning", hour: "09:00" }
    );
    const exact = switchTimingMode(state, "exact", NOON);
    const resolved = resolveTimingWindows(exact, NOON);

    expect(exact.dropoff.date).toBe("2030-01-10");
    expect(resolved.dropoffFrom >= resolved.pickupFrom).toBe(true);
    expect(resolved.dropoffFrom.slice(0, 10)).toBe("2030-01-10");
  });

  it("moves the delivery to the next day only after an evening pickup", () => {
    const state = flexible(
      { date: "2030-01-10", dateUntil: "2030-01-10", slot: "evening", hour: "19:00" },
      { date: "2030-01-10", dateUntil: "2030-01-10", slot: "morning", hour: "09:00" }
    );

    expect(switchTimingMode(state, "exact", NOON).dropoff.date).toBe("2030-01-11");
  });

  it("leaves a day the requester set in the future alone, and goes back untouched", () => {
    const state = flexible({ date: "2030-01-10", dateUntil: "2030-01-12" });
    const exact = switchTimingMode(state, "exact", NOON);

    expect(exact.pickup).toEqual(state.pickup);
    expect(switchTimingMode(exact, "flexible", NOON)).toEqual({ ...exact, mode: "flexible" });
  });
});
