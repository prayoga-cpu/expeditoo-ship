import { describe, expect, it } from "vitest";

import { MAX_PICKUP_DATES } from "@/lib/pickup-windows";
import {
  ISO_WEEKDAYS,
  TIME_SLOTS,
  dropoffModeOf,
  pickupDates,
  resolveTimingWindows,
  switchDropoffMode,
  switchTimingMode,
  type EndpointTiming,
  type TimingState,
} from "../timing";
import { timingFromListing } from "../from-listing";

/**
 * timing_per_end_spec.md: each end answers « vos dates sont-elles fixes ? »
 * for itself (R12), and a pickup on « date précise » may name several days
 * (R14). 2030-01-02 is a Wednesday; dates are local, so this holds anywhere.
 */
const NOW = new Date(2029, 11, 1, 10, 0);

const endpoint = (over: Partial<EndpointTiming> = {}): EndpointTiming => ({
  date: "2030-01-02",
  dateUntil: "2030-01-02",
  slot: "morning",
  hour: "09:00",
  periods: [...TIME_SLOTS],
  days: [...ISO_WEEKDAYS],
  ...over,
});

const state = (over: Partial<TimingState> = {}): TimingState => ({
  mode: "exact",
  pickup: endpoint(),
  dropoff: endpoint({ date: "2030-01-10", dateUntil: "2030-01-14" }),
  ...over,
});

describe("the delivery's own answer (R12)", () => {
  it("follows the pickup until it answers for itself", () => {
    expect(dropoffModeOf(state())).toBe("exact");
    expect(dropoffModeOf(state({ mode: "flexible" }))).toBe("flexible");
    expect(dropoffModeOf(state({ dropoffMode: "flexible" }))).toBe("flexible");
  });

  it("resolves a precise pickup with a flexible delivery", () => {
    const resolved = resolveTimingWindows(state({ dropoffMode: "flexible" }), NOW);

    expect(resolved.isFlexible).toBe(false);
    expect(resolved.dropoffIsFlexible).toBe(true);
    expect(resolved.pickupFrom).toBe("2030-01-02T09:00");
    expect(resolved.pickupUntil).toBe("2030-01-02T10:00");
    // The delivery is a range, first slot to last.
    expect(resolved.dropoffFrom).toBe("2030-01-10T06:00");
    expect(resolved.dropoffUntil).toBe("2030-01-14T22:00");
  });

  it("resolves a flexible pickup with a precise delivery", () => {
    const resolved = resolveTimingWindows(
      state({
        mode: "flexible",
        dropoffMode: "exact",
        pickup: endpoint({ dateUntil: "2030-01-05" }),
      }),
      NOW
    );

    expect(resolved.isFlexible).toBe(true);
    expect(resolved.dropoffIsFlexible).toBe(false);
    expect(resolved.pickupUntil).toBe("2030-01-05T22:00");
    expect(resolved.dropoffFrom).toBe("2030-01-10T09:00");
    expect(resolved.dropoffUntil).toBe("2030-01-10T10:00");
  });

  it("narrows weekdays and times of day on the flexible end only", () => {
    const resolved = resolveTimingWindows(
      state({
        dropoffMode: "flexible",
        pickup: endpoint({ periods: ["morning"], days: [3] }),
        dropoff: endpoint({
          date: "2030-01-07",
          dateUntil: "2030-01-13",
          periods: ["evening"],
          days: [1, 2],
        }),
      }),
      NOW
    );

    // The precise pickup names its own hour: full sets, whatever the fields hold.
    expect(resolved.pickupDays).toEqual([...ISO_WEEKDAYS]);
    expect(resolved.pickupPeriods).toEqual([...TIME_SLOTS]);
    expect(resolved.dropoffDays).toEqual([1, 2]);
    expect(resolved.dropoffPeriods).toEqual(["evening"]);
  });

  it("keeps the delivery's answer when the pickup's toggle is pressed", () => {
    const flexibleDelivery = state({ dropoffMode: "flexible" });
    expect(switchTimingMode(flexibleDelivery, "flexible", NOW).dropoffMode).toBe("flexible");
    expect(
      switchTimingMode({ ...flexibleDelivery, mode: "flexible" }, "exact", NOW).dropoffMode
    ).toBe("flexible");
  });

  it("moves a precise delivery to the day after a later pickup", () => {
    const before = state({
      mode: "flexible",
      pickup: endpoint({ date: "2030-01-20", dateUntil: "2030-01-25" }),
      dropoff: endpoint({ date: "2030-01-10", dateUntil: "2030-01-12" }),
    });
    const after = switchDropoffMode(before, "exact");

    expect(after.dropoffMode).toBe("exact");
    expect(after.dropoff.date).toBe("2030-01-21");
    expect(after.mode).toBe("flexible");
    // Pressing the answer it already has changes nothing.
    expect(switchDropoffMode(after, "exact")).toBe(after);
  });
});

describe("several precise pickup dates (R14)", () => {
  const several = state({
    pickup: endpoint({ moreDates: ["2030-01-08", "2030-01-04"] }),
  });

  it("orders them, drops repeats and blanks, and caps the set", () => {
    expect(pickupDates(several.pickup)).toEqual(["2030-01-02", "2030-01-04", "2030-01-08"]);
    expect(
      pickupDates(endpoint({ moreDates: ["2030-01-02", "", "2030-01-03"] }))
    ).toEqual(["2030-01-02", "2030-01-03"]);
    const many = Array.from({ length: 10 }, (_, i) => `2030-02-${String(i + 1).padStart(2, "0")}`);
    expect(pickupDates(endpoint({ moreDates: many }))).toHaveLength(MAX_PICKUP_DATES);
  });

  it("gives each date its own window and the pair their envelope", () => {
    const resolved = resolveTimingWindows(several, NOW);

    expect(resolved.pickupWindows).toEqual([
      { from: "2030-01-02T09:00", until: "2030-01-02T10:00" },
      { from: "2030-01-04T09:00", until: "2030-01-04T10:00" },
      { from: "2030-01-08T09:00", until: "2030-01-08T10:00" },
    ]);
    expect(resolved.pickupFrom).toBe("2030-01-02T09:00");
    expect(resolved.pickupUntil).toBe("2030-01-08T10:00");
    expect(resolved.isFlexible).toBe(false);
  });

  it("sends no set for one date, or for a flexible pickup", () => {
    expect(resolveTimingWindows(state(), NOW).pickupWindows).toEqual([]);
    expect(
      resolveTimingWindows({ ...several, mode: "flexible" }, NOW).pickupWindows
    ).toEqual([]);
  });
});

describe("a saved request opens as it was answered", () => {
  const job = (over: Record<string, unknown>) =>
    ({
      pickupFrom: new Date(2030, 0, 2, 9, 0).toISOString(),
      pickupUntil: new Date(2030, 0, 2, 10, 0).toISOString(),
      dropoffFrom: new Date(2030, 0, 10, 6, 0).toISOString(),
      dropoffUntil: new Date(2030, 0, 14, 22, 0).toISOString(),
      isFlexible: false,
      pickupDays: [...ISO_WEEKDAYS],
      pickupPeriods: [...TIME_SLOTS],
      dropoffDays: [...ISO_WEEKDAYS],
      dropoffPeriods: [...TIME_SLOTS],
      ...over,
    }) as unknown as Parameters<typeof timingFromListing>[0];

  it("reads the delivery's own answer, and one answer for both when it gave none", () => {
    expect(timingFromListing(job({})).timing.dropoffMode).toBeUndefined();
    const mixed = timingFromListing(job({ dropoffIsFlexible: true })).timing;
    expect(mixed.mode).toBe("exact");
    expect(mixed.dropoffMode).toBe("flexible");
    expect(mixed.dropoff.dateUntil).toBe("2030-01-14");
  });

  it("reads several dates back as the first and the others", () => {
    const span = (day: number) => ({
      from: new Date(2030, 0, day, 9, 0).toISOString(),
      until: new Date(2030, 0, day, 10, 0).toISOString(),
    });
    const { timing } = timingFromListing(
      job({
        pickupUntil: new Date(2030, 0, 8, 10, 0).toISOString(),
        pickupWindows: [span(2), span(4), span(8)],
      })
    );

    expect(timing.pickup.date).toBe("2030-01-02");
    expect(timing.pickup.hour).toBe("09:00");
    expect(timing.pickup.moreDates).toEqual(["2030-01-04", "2030-01-08"]);
    // Resolving it again gives the same windows: nothing drifts on a re-save.
    expect(resolveTimingWindows(timing, NOW).pickupWindows).toHaveLength(3);
  });
});

