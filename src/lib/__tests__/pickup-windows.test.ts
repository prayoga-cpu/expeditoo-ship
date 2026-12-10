import { describe, expect, it } from "vitest";

import { offerablePeriods } from "@/lib/offer-slots";
import { rearmedWindow } from "@/lib/listing-window";
import {
  MAX_PICKUP_DATES,
  hasSeveralPickupDates,
  pickupIntervals,
  pickupWindowsProblem,
} from "@/lib/pickup-windows";

/** timing_per_end_spec.md §3: several precise pickup dates on one request. */
const at = (day: number, hour: number) => new Date(Date.UTC(2030, 0, day, hour));
const span = (day: number) => ({ from: at(day, 9), until: at(day, 10) });
const envelope = { from: at(2, 9), until: at(8, 10) };

describe("pickupWindowsProblem", () => {
  it("accepts an ordered set that is its own envelope", () => {
    expect(pickupWindowsProblem([span(2), span(4), span(8)], envelope)).toBeNull();
  });

  it("refuses one window, too many, an inverted one, or a set out of order", () => {
    expect(pickupWindowsProblem([span(2)], envelope)).toBe("TOO_FEW");
    const many = Array.from({ length: MAX_PICKUP_DATES + 1 }, (_, i) => span(i + 2));
    expect(pickupWindowsProblem(many, envelope)).toBe("TOO_MANY");
    expect(
      pickupWindowsProblem([span(2), { from: at(8, 10), until: at(8, 10) }], envelope)
    ).toBe("INVERTED");
    expect(pickupWindowsProblem([span(4), span(2), span(8)], envelope)).toBe("UNORDERED");
  });

  it("refuses a set the pickup pair does not frame exactly", () => {
    expect(pickupWindowsProblem([span(3), span(8)], envelope)).toBe("OUTSIDE_ENVELOPE");
    expect(pickupWindowsProblem([span(2), span(6)], envelope)).toBe("OUTSIDE_ENVELOPE");
  });
});

describe("pickupIntervals", () => {
  const listing = { pickupFrom: envelope.from, pickupUntil: envelope.until };
  const stored = [span(2), span(8)].map((s) => ({
    from: s.from.toISOString(),
    until: s.until.toISOString(),
  }));

  it("is the one window for the ordinary request", () => {
    expect(pickupIntervals(listing)).toEqual([envelope]);
    expect(pickupIntervals({ ...listing, pickupWindows: null })).toEqual([envelope]);
    expect(hasSeveralPickupDates({ pickupWindows: null })).toBe(false);
  });

  it("is each named date when several were named", () => {
    expect(pickupIntervals({ ...listing, pickupWindows: stored })).toEqual([span(2), span(8)]);
    expect(hasSeveralPickupDates({ pickupWindows: stored })).toBe(true);
  });
});

describe("the offer form's gate", () => {
  const window = {
    ...envelope,
    isFlexible: false,
    windows: [span(2), span(8)],
  };
  const now = at(1, 0);

  it("opens the named days and closes the days between them", () => {
    expect(offerablePeriods("2030-01-02", window, now, 0)).toContain("morning");
    expect(offerablePeriods("2030-01-08", window, now, 0)).toContain("morning");
    // The 5th sits inside the envelope and inside no named date.
    expect(offerablePeriods("2030-01-05", window, now, 0)).toEqual([]);
  });

  it("is the whole window without named days", () => {
    const plain = { ...envelope, isFlexible: false };
    expect(offerablePeriods("2030-01-05", plain, now, 0).length).toBeGreaterThan(0);
  });
});

describe("a window that slides on a re-board", () => {
  it("drops the dates it framed", () => {
    const now = new Date("2030-02-01T00:00:00Z");
    const slid = rearmedWindow(
      {
        pickupFrom: at(2, 9),
        pickupUntil: at(8, 10),
        dropoffFrom: at(9, 9),
        dropoffUntil: at(9, 10),
      },
      now
    );

    expect(slid.pickupFrom.getTime()).toBeGreaterThan(now.getTime());
    expect(slid.pickupWindows).toBeNull();
  });
});
