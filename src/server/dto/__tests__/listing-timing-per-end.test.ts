import { describe, expect, it } from "vitest";

import { createListingSchema, storedPickupWindows } from "@/server/dto/listings.dto";

/** timing_per_end_spec.md: what the API accepts for R12 and R14. */
const endpoint = (over: Record<string, unknown> = {}) => ({
  lat: 45.75,
  lng: 4.85,
  address: "12 rue A",
  city: "Lyon",
  postalCode: "69003",
  locationType: "house",
  ...over,
});

const payload = (over: Record<string, unknown> = {}) => ({
  title: "Two-seater sofa",
  description: "A sofa and a coffee table, ground floor at both ends.",
  weightKg: 80,
  pickup: endpoint(),
  dropoff: endpoint({ lat: 43.3, lng: 5.37, city: "Marseille", postalCode: "13001" }),
  pickupFrom: "2030-01-02T09:00:00.000Z",
  pickupUntil: "2030-01-08T10:00:00.000Z",
  dropoffFrom: "2030-01-10T06:00:00.000Z",
  dropoffUntil: "2030-01-12T20:00:00.000Z",
  isFlexible: false,
  budgetCents: 25_000,
  ...over,
});

const span = (day: string) => ({
  from: `2030-01-${day}T09:00:00.000Z`,
  until: `2030-01-${day}T10:00:00.000Z`,
});

const messages = (input: unknown): string[] => {
  const result = createListingSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("several precise pickup dates", () => {
  it("accepts a set framed by the pickup pair, and stores it as instants", () => {
    const parsed = createListingSchema.parse(
      payload({ pickupWindows: [span("02"), span("04"), span("08")] })
    );
    expect(storedPickupWindows(parsed.pickupWindows)).toEqual([
      span("02"),
      span("04"),
      span("08"),
    ]);
  });

  it("stores none for the ordinary request", () => {
    expect(storedPickupWindows(createListingSchema.parse(payload()).pickupWindows)).toBeNull();
    expect(storedPickupWindows([])).toBeNull();
  });

  it("refuses them on a flexible pickup", () => {
    expect(
      messages(payload({ isFlexible: true, pickupWindows: [span("02"), span("08")] }))
    ).toContain("PICKUP_WINDOWS_REQUIRES_EXACT");
  });

  it("refuses a set the pair does not frame, one out of order, or a single one", () => {
    expect(messages(payload({ pickupWindows: [span("03"), span("08")] }))).toContain(
      "PICKUP_WINDOWS_OUTSIDE_ENVELOPE"
    );
    expect(
      messages(payload({ pickupWindows: [span("04"), span("02"), span("08")] }))
    ).toContain("PICKUP_WINDOWS_UNORDERED");
    expect(messages(payload({ pickupWindows: [span("02")] }))).toContain(
      "PICKUP_WINDOWS_TOO_FEW"
    );
  });
});

describe("each end's own flexibility", () => {
  it("lets a flexible delivery narrow its days beside a precise pickup", () => {
    expect(
      messages(payload({ dropoffIsFlexible: true, dropoffDays: [1, 2], dropoffPeriods: ["morning"] }))
    ).toEqual([]);
  });

  it("still refuses a narrowed set on the end that is precise", () => {
    expect(messages(payload({ dropoffIsFlexible: true, pickupDays: [1] }))).toContain(
      "AVAILABILITY_REQUIRES_FLEXIBLE"
    );
    expect(
      messages(payload({ isFlexible: true, dropoffIsFlexible: false, dropoffDays: [1] }))
    ).toContain("AVAILABILITY_REQUIRES_FLEXIBLE");
  });

  it("has the delivery follow the pickup when it does not say", () => {
    expect(messages(payload({ isFlexible: true, dropoffDays: [1, 2] }))).toEqual([]);
    expect(messages(payload({ dropoffDays: [1, 2] }))).toContain(
      "AVAILABILITY_REQUIRES_FLEXIBLE"
    );
  });
});
