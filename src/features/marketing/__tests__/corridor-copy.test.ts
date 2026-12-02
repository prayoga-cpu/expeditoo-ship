import { describe, expect, it } from "vitest";
import {
  corridorDescription,
  corridorTitle,
  euros,
  groupByDeparture,
  postHref,
  routeLabel,
  townLabel,
} from "../corridor-copy";
import type { CorridorDetail, CorridorSummary } from "@/server/dto/corridors.dto";

const lyon = { name: "Lyon", country: "FR" };
const nantes = { name: "Nantes", country: "FR" };
const summary = (from = lyon, to = nantes, requests = 4): CorridorSummary => ({
  slug: "x",
  from,
  to,
  requests,
  openNow: 1,
});
const detail = (over: Partial<CorridorDetail> = {}): CorridorDetail => ({
  ...summary(),
  budget: null,
  carriers: null,
  latest: [],
  reverse: null,
  ...over,
});

describe("corridor copy", () => {
  it("names a town with its country only outside France", () => {
    expect(townLabel(lyon)).toBe("Lyon");
    expect(townLabel({ name: "Bruxelles", country: "BE" })).toBe("Bruxelles (Belgique)");
  });

  it("titles the page with the direction", () => {
    expect(routeLabel(summary())).toBe("Lyon → Nantes");
    expect(corridorTitle(summary())).toBe("Transport Lyon → Nantes : demandes et transporteurs");
  });

  it("formats euros whole when whole", () => {
    expect(euros(12_000).replace(/\s/g, " ")).toBe("120 €");
    expect(euros(12_050).replace(/\s/g, " ")).toBe("120,50 €");
  });

  it("describes only what the numbers support", () => {
    const bare = corridorDescription(detail());
    expect(bare).toContain("4 demandes publiées sur Lyon → Nantes");
    expect(bare).not.toMatch(/médian|transporteur déclar/);

    const full = corridorDescription(detail({ requests: 6, budget: { median: 9_000, min: 5_000, max: 20_000 }, carriers: 1 })).replace(/\s/g, " ");
    expect(full).toContain("budget médian 90 €");
    expect(full).toContain("1 transporteur déclare ce trajet");
  });

  it("keeps the description short enough for a result", () => {
    const text = corridorDescription(detail({ requests: 12, budget: { median: 9_000, min: 1, max: 2 }, carriers: 14 }));
    expect(text.length).toBeLessThanOrEqual(220);
  });

  it("prefills the post form with the two towns, escaped", () => {
    expect(postHref(summary(lyon, { name: "Saint-Étienne", country: "FR" }))).toBe(
      "/create?from=Lyon&to=Saint-%C3%89tienne"
    );
  });

  it("groups by departure, busiest first", () => {
    const groups = groupByDeparture([
      summary(nantes, lyon, 3),
      summary(lyon, nantes, 5),
      summary(lyon, { name: "Paris", country: "FR" }, 4),
    ]);
    expect(groups.map((g) => g.from.name)).toEqual(["Lyon", "Nantes"]);
    expect(groups[0].corridors).toHaveLength(2);
  });
});
