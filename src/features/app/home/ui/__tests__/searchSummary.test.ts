import { describe, expect, it } from "vitest";

import { searchSummary } from "../RouteSearchBar";

/** V23 — the card's closed line on a phone. */
const place = (label: string) => ({ label, lat: 45, lng: 4 });
const days = (count: number) => `${count} j`;

describe("searchSummary", () => {
  it("invites a search when nothing is searched", () => {
    expect(searchSummary({ from: null, to: null, days: [] }, "Rechercher", days)).toBe("Rechercher");
  });

  it("names a departure alone", () => {
    expect(searchSummary({ from: place("Lyon"), to: null, days: [] }, "x", days)).toBe("Lyon");
  });

  it("names both ends, and counts the days when some are chosen", () => {
    expect(
      searchSummary({ from: place("Bordeaux"), to: place("Paris"), days: ["2026-12-20", "2026-12-21"] }, "x", days)
    ).toBe("Bordeaux → Paris · 2 j");
  });
});
