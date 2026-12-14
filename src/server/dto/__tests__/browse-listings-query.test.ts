import { describe, it, expect } from "vitest";
import { browseListingsQuerySchema } from "@/server/dto/listings.dto";

const parse = (query: Record<string, string>) =>
  browseListingsQuerySchema.parse(query);

describe("browseListingsQuerySchema", () => {
  // board_route_search_spec.md §12 — « Titre de l'annonce ».
  it("trims the title search and keeps it as typed", () => {
    expect(parse({ q: "  Canapé d'angle " }).q).toBe("Canapé d'angle");
    expect(parse({ q: "100042" }).q).toBe("100042");
    expect(parse({ q: "   " }).q).toBe("");
    expect(parse({}).q).toBeUndefined();
  });

  it("refuses a title search longer than the box allows", () => {
    expect(() => parse({ q: "a".repeat(121) })).toThrow();
    expect(parse({ q: "a".repeat(120) }).q).toHaveLength(120);
  });

  it("coerces the corridor's four coordinates", () => {
    const parsed = parse({
      fromLat: "44.84",
      fromLng: "-0.58",
      toLat: "48.86",
      toLng: "2.35",
      radiusKm: "75",
    });

    expect(parsed.fromLat).toBe(44.84);
    expect(parsed.toLng).toBe(2.35);
    expect(parsed.radiusKm).toBe(75);
  });

  it("splits the comma-separated days", () => {
    expect(parse({ days: "2026-09-02,2026-09-05" }).days).toEqual([
      "2026-09-02",
      "2026-09-05",
    ]);
  });

  it("rejects a day that is not a calendar date", () => {
    expect(() => parse({ days: "next tuesday" })).toThrow();
  });

  it("rejects more days than the board will expand", () => {
    // The cap is what bounds the OR the DAL builds.
    const tooMany = Array.from({ length: 32 }, (_, i) =>
      `2026-09-${String(i + 1).padStart(2, "0")}`
    ).join(",");

    expect(() => parse({ days: tooMany })).toThrow();
  });

  it("accepts the three time slots and rejects anything else", () => {
    expect(parse({ slots: "morning,evening" }).slots).toEqual([
      "morning",
      "evening",
    ]);
    expect(() => parse({ slots: "lunchtime" })).toThrow();
  });

  it("defaults the timezone offset to UTC", () => {
    expect(parse({}).tzOffset).toBe(0);
  });

  it("accepts a negative offset, as Europe/Paris reports in summer", () => {
    expect(parse({ tzOffset: "-120" }).tzOffset).toBe(-120);
  });

  it("rejects an offset no timezone has", () => {
    expect(() => parse({ tzOffset: "5000" })).toThrow();
  });

  it("splits the étapes on semicolons, not commas", () => {
    // A comma already separates one pair's halves.
    const parsed = parse({ via: "45.76,4.84;47.90,1.90" });

    expect(parsed.via).toEqual([
      { lat: 45.76, lng: 4.84 },
      { lat: 47.9, lng: 1.9 },
    ]);
  });

  it("rejects a half-written étape rather than inventing a point", () => {
    // `Number("")` is 0, which would pass as a real point in the Atlantic.
    expect(() => parse({ via: "45.7," })).toThrow();
    expect(() => parse({ via: ",4.84" })).toThrow();
    expect(() => parse({ via: "45.7" })).toThrow();
  });

  it("rejects more étapes than a path may hold", () => {
    const many = ["45.7,4.8", "47.9,1.9", "46.5,0.3", "45.0,1.0"].join(";");

    expect(() => parse({ via: many })).toThrow();
  });

  it("bounds the corridor endpoints to real coordinates", () => {
    // Unbounded, these reach the trigonometric SQL as Infinity.
    expect(() => parse({ fromLat: "Infinity" })).toThrow();
    expect(() => parse({ fromLat: "91" })).toThrow();
    expect(() => parse({ toLng: "-181" })).toThrow();
  });

  it("leaves the location filters absent when nothing is passed", () => {
    const parsed = parse({});

    expect(parsed.fromLat).toBeUndefined();
    expect(parsed.via).toBeUndefined();
    expect(parsed.days).toBeUndefined();
    expect(parsed.slots).toBeUndefined();
  });
});

// V22 — « Urgentes », decided on the server so paging stays right.
describe("browseListingsQuerySchema, urgent", () => {
  it("reads 1 as on and anything absent as off", () => {
    expect(parse({ urgent: "1" }).urgent).toBe(true);
    expect(parse({}).urgent).toBe(false);
  });

  it("refuses a value that is not 1", () => {
    expect(() => parse({ urgent: "yes" })).toThrow();
  });
});
