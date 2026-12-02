import { describe, expect, it } from "vitest";
import {
  aggregateCorridors,
  budgetSummary,
  cityKey,
  corridorSlug,
  displayName,
  median,
  type RequestFact,
} from "../corridors";

const fact = (over: Partial<RequestFact> = {}): RequestFact => ({
  requesterId: "u1",
  status: "open",
  origin: "direct",
  pickupCity: "Lyon",
  pickupCountry: "FR",
  dropoffCity: "Nantes",
  dropoffCountry: "FR",
  budgetCents: 10_000,
  pickupLat: 45.76,
  pickupLng: 4.83,
  dropoffLat: 47.21,
  dropoffLng: -1.55,
  openNow: true,
  ...over,
});

/** `n` requests from `people` different requesters. */
const requests = (n: number, people: number, over: Partial<RequestFact> = {}) =>
  Array.from({ length: n }, (_, i) => fact({ requesterId: `u${i % people}`, ...over }));

describe("cityKey", () => {
  it("makes accents, case, arrondissements and postal codes one town", () => {
    for (const raw of ["Lyon", "LYON", "lyon ", "Lyon 3ème", "Lyon 3e", "Lyon (69003)", "Lyon 69003 Cedex"]) {
      expect(cityKey(raw)).toBe("lyon");
    }
    expect(cityKey("Paris 15e")).toBe("paris");
  });

  it("expands St and Ste, and ignores hyphens and accents", () => {
    expect(cityKey("St Étienne")).toBe("saint etienne");
    expect(cityKey("Saint-Étienne")).toBe("saint etienne");
    expect(cityKey("Ste-Foy-lès-Lyon")).toBe("sainte foy les lyon");
  });

  it("is empty when only a postal code was typed", () => {
    expect(cityKey("69003")).toBe("");
    expect(cityKey("  ")).toBe("");
  });
});

describe("corridorSlug", () => {
  it("reads « de vers à », leaves France bare and tags another country", () => {
    expect(corridorSlug({ key: "lyon", country: "FR" }, { key: "nantes", country: "FR" })).toBe("lyon-vers-nantes");
    expect(corridorSlug({ key: "paris", country: "FR" }, { key: "bruxelles", country: "BE" })).toBe("paris-vers-bruxelles-be");
  });

  it("keeps a town called « Vers-Pont-du-Gard » distinct from the separator", () => {
    const slug = corridorSlug({ key: "vers pont du gard", country: "FR" }, { key: "nantes", country: "FR" });
    expect(slug).toBe("vers-pont-du-gard-vers-nantes");
  });

  it("is directional", () => {
    const a = { key: "lyon", country: "FR" };
    const b = { key: "nantes", country: "FR" };
    expect(corridorSlug(a, b)).not.toBe(corridorSlug(b, a));
  });
});

describe("displayName", () => {
  it("picks the most frequent spelling", () => {
    expect(displayName(["Lyon", "Lyon", "Lyon 3ème"])).toBe("Lyon");
  });
  it("title-cases a town typed all in one case", () => {
    expect(displayName(["LYON"])).toBe("Lyon");
    expect(displayName(["saint-étienne"])).toBe("Saint-Étienne");
    expect(displayName(["l'isle-adam"])).toBe("L'Isle-Adam");
  });
  it("leaves a mixed-case spelling alone", () => {
    expect(displayName(["Aix-en-Provence"])).toBe("Aix-en-Provence");
  });
});

describe("aggregateCorridors — the bar", () => {
  it("needs 3 requests", () => {
    expect(aggregateCorridors(requests(2, 2))).toHaveLength(0);
    expect(aggregateCorridors(requests(3, 2))).toHaveLength(1);
  });

  it("needs 2 different requesters, however many requests one person posts", () => {
    expect(aggregateCorridors(requests(10, 1))).toHaveLength(0);
    expect(aggregateCorridors(requests(3, 2))).toHaveLength(1);
  });

  it("counts spellings of one town as one corridor", () => {
    const facts = [
      fact({ requesterId: "a", pickupCity: "Lyon" }),
      fact({ requesterId: "b", pickupCity: "LYON 3ème" }),
      fact({ requesterId: "c", pickupCity: "lyon (69003)" }),
    ];
    const [corridor] = aggregateCorridors(facts);
    expect(corridor.slug).toBe("lyon-vers-nantes");
    expect(corridor.requests).toBe(3);
  });

  it("keeps the two directions apart", () => {
    const facts = [
      ...requests(3, 2),
      ...requests(3, 2, { pickupCity: "Nantes", dropoffCity: "Lyon" }),
    ];
    expect(aggregateCorridors(facts).map((c) => c.slug).sort()).toEqual([
      "lyon-vers-nantes",
      "nantes-vers-lyon",
    ]);
  });

  it("ignores drafts, scheduled, cancelled and escalated requests", () => {
    const base = requests(3, 2);
    for (const status of ["draft", "scheduled", "cancelled"]) {
      expect(aggregateCorridors([...requests(2, 2), fact({ requesterId: "z", status })])).toHaveLength(0);
    }
    expect(aggregateCorridors([...requests(2, 2), fact({ requesterId: "z", origin: "expedion" })])).toHaveLength(0);
    expect(aggregateCorridors(base)).toHaveLength(1);
  });

  it("counts awarded, completed and expired requests as demand", () => {
    const facts = ["awarded", "completed", "expired"].map((status, i) => fact({ requesterId: `u${i % 2}`, status, openNow: false }));
    const [corridor] = aggregateCorridors(facts);
    expect(corridor.requests).toBe(3);
    expect(corridor.openNow).toBe(0);
  });

  it("is not a corridor when both ends are the same town", () => {
    expect(aggregateCorridors(requests(3, 2, { dropoffCity: "Lyon 2e" }))).toHaveLength(0);
  });

  it("skips a request with no identifiable town", () => {
    expect(aggregateCorridors(requests(3, 2, { pickupCity: "69003" }))).toHaveLength(0);
  });

  it("separates a foreign town of the same name", () => {
    const facts = [...requests(3, 2), ...requests(3, 2, { dropoffCountry: "BE" })];
    expect(aggregateCorridors(facts).map((c) => c.slug).sort()).toEqual(["lyon-vers-nantes", "lyon-vers-nantes-be"]);
  });
});

describe("aggregateCorridors — what it reports", () => {
  it("counts open ones, averages the pins, and orders busiest first", () => {
    const facts = [
      ...requests(5, 3, { pickupCity: "Paris", dropoffCity: "Lille" }),
      ...requests(3, 2, { openNow: false }),
    ];
    const result = aggregateCorridors(facts);
    expect(result.map((c) => c.slug)).toEqual(["paris-vers-lille", "lyon-vers-nantes"]);
    expect(result[0].openNow).toBe(5);
    expect(result[1].openNow).toBe(0);
    expect(result[1].fromPin).toEqual({ lat: 45.76, lng: 4.83 });
  });

  it("has no pin when no request carries one", () => {
    const [c] = aggregateCorridors(requests(3, 2, { pickupLat: null, pickupLng: null }));
    expect(c.fromPin).toBeNull();
    expect(c.toPin).not.toBeNull();
  });

  it("never carries a requester id or an address in its output", () => {
    const [c] = aggregateCorridors(requests(3, 2));
    expect(JSON.stringify(c)).not.toMatch(/u0|u1|requesterId/);
  });
});

describe("budgets", () => {
  it("median of an odd and an even count", () => {
    expect(median([300, 100, 200])).toBe(200);
    expect(median([100, 200, 300, 400])).toBe(250);
    expect(median([])).toBeNull();
  });

  it("gives no figure under 5 requests, and the range from 5", () => {
    expect(budgetSummary([100, 200, 300, 400])).toBeNull();
    expect(budgetSummary([100, 200, 300, 400, 500])).toEqual({ median: 300, min: 100, max: 500 });
  });
});
