import { describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({ default: () => () => null }));

import { routePinsOf } from "../JobDetail";
import type { Job } from "../../types";

/** Ticket #NCBCGEFJ: the map is drawn only for a job that has both pins. */
const job = (over: Partial<Job>) =>
  ({
    pickupCity: "Lille",
    dropoffCity: "Bruxelles",
    pickupLat: 50.63,
    pickupLng: 3.06,
    dropoffLat: 50.85,
    dropoffLng: 4.35,
    ...over,
  }) as Job;

describe("routePinsOf", () => {
  it("returns both ends with their towns when the job is pinned", () => {
    expect(routePinsOf(job({}))).toEqual({
      pickupLat: 50.63,
      pickupLng: 3.06,
      dropoffLat: 50.85,
      dropoffLng: 4.35,
      pickupCity: "Lille",
      dropoffCity: "Bruxelles",
    });
  });

  it.each([
    ["pickup", { pickupLat: null }],
    ["pickup", { pickupLng: null }],
    ["delivery", { dropoffLat: null }],
    ["delivery", { dropoffLng: null }],
  ])("draws nothing when a %s coordinate is missing", (_end, over) => {
    expect(routePinsOf(job(over as Partial<Job>))).toBeNull();
  });
});
