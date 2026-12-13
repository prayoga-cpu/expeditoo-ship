import { describe, expect, it } from "vitest";

import {
  createCarrierRouteSchema,
  MAX_ROUTE_WAYPOINTS,
  updateCarrierRouteSchema,
} from "../carrier-routes.dto";

/** client_answers_2026_12_13_spec.md §3 */
const end = (city: string, lat: number, lng: number) => ({
  city,
  postalCode: "33000",
  lat,
  lng,
});

const base = {
  kind: "recurring" as const,
  origin: end("Bordeaux", 44.84, -0.58),
  destination: end("Paris", 48.86, 2.35),
  daysOfWeek: [3],
};

const stop = (label: string, lat: number, lng: number) => ({ label, lat, lng });

describe("a trajet's stops", () => {
  it("defaults to none, so every trajet declared before still validates", () => {
    expect(createCarrierRouteSchema.parse(base).waypoints).toEqual([]);
  });

  it("keeps the stops in the order given", () => {
    const parsed = createCarrierRouteSchema.parse({
      ...base,
      waypoints: [stop("Limoges", 45.83, 1.26), stop("Orléans", 47.9, 1.9)],
    });

    expect(parsed.waypoints.map((w) => w.label)).toEqual(["Limoges", "Orléans"]);
  });

  it("refuses more stops than the path can hold", () => {
    const waypoints = Array.from({ length: MAX_ROUTE_WAYPOINTS + 1 }, (_, i) =>
      stop(`Étape ${i}`, 45 + i * 0.5, 1 + i * 0.1)
    );

    expect(createCarrierRouteSchema.safeParse({ ...base, waypoints }).success).toBe(false);
  });

  it("refuses a stop without a pin", () => {
    const result = createCarrierRouteSchema.safeParse({
      ...base,
      waypoints: [{ label: "Limoges" }],
    });

    expect(result.success).toBe(false);
  });

  it("refuses a stop that repeats an end or the stop before it", () => {
    const issues = (waypoints: unknown[]) => {
      const result = createCarrierRouteSchema.safeParse({ ...base, waypoints });
      return result.success ? [] : result.error.issues.map((issue) => issue.message);
    };

    expect(issues([stop("Bordeaux", 44.84, -0.58)])).toContain("WAYPOINT_DUPLICATE");
    expect(issues([stop("Paris", 48.86, 2.35)])).toContain("WAYPOINT_DUPLICATE");
    expect(
      issues([stop("Limoges", 45.83, 1.26), stop("Limoges", 45.83, 1.26)])
    ).toContain("WAYPOINT_DUPLICATE");
  });

  it("leaves the stops alone when a patch does not name them", () => {
    expect(updateCarrierRouteSchema.parse({ isActive: false }).waypoints).toBeUndefined();
  });
});
