import { describe, expect, it } from "vitest";

import { routeMatchQuery, type MatchableRoute } from "../carrier-route-matching";

/** client_answers_2026_12_13_spec.md §3 — the trip card's board link carries the stops. */
const route = (over: Partial<MatchableRoute> = {}): MatchableRoute => ({
  kind: "recurring",
  daysOfWeek: [3],
  dates: [],
  validFrom: null,
  validUntil: null,
  originCity: "Bordeaux",
  originLat: 44.84,
  originLng: -0.58,
  destinationCity: "Paris",
  destinationLat: 48.86,
  destinationLng: 2.35,
  radiusKm: 50,
  capacityKg: null,
  ...over,
});

describe("routeMatchQuery — stops", () => {
  it("adds nothing for a straight trajet", () => {
    const query = routeMatchQuery(route(), new Date(2026, 8, 1));

    expect(query.via).toBeUndefined();
    expect(query.viaLabels).toBeUndefined();
  });

  it("writes the stops the way the board reads them", () => {
    const query = routeMatchQuery(
      route({
        waypoints: [
          { label: "Limoges", lat: 45.83, lng: 1.26 },
          { label: "Orléans | Loiret", lat: 47.9, lng: 1.9 },
        ],
      }),
      new Date(2026, 8, 1)
    );

    expect(query.via).toBe("45.83,1.26;47.9,1.9");
    expect(query.viaLabels).toBe("Limoges|Orléans   Loiret");
  });
});
