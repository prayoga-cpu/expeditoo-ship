import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTableColumns } from "drizzle-orm";

vi.mock("next/cache", () => ({ unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn }));
vi.mock("@/server/services/user.service", () => ({ hasAnyRole: vi.fn() }));
vi.mock("@/server/dal/carriers.dal", () => ({ carriersDal: { getByUserId: vi.fn() } }));
vi.mock("@/server/dal/corridors.dal", () => ({
  corridorsDal: { publishedSince: vi.fn(), discoverableTrajets: vi.fn() },
}));

import { listings } from "@/db/schema/listings";
import { corridorsDal } from "@/server/dal/corridors.dal";
import { corridorsService, publicCorridors } from "../corridors.service";

/**
 * corridor_pages_spec.md §3–4 — a route page is public and cached for an hour,
 * so the service is what keeps a request's owner, address and coordinates off
 * it. Rows here carry **every** listings column with a marker value, to prove
 * the schemas — not the DAL's select — decide what is published.
 */

const published = vi.mocked(corridorsDal.publishedSince);
const trajets = vi.mocked(corridorsDal.discoverableTrajets);
const NOW = new Date("2026-12-02T10:00:00Z");
const FUTURE = new Date("2026-12-20T10:00:00Z");

let seq = 0;
function row(over: Record<string, unknown> = {}) {
  seq += 1;
  const everything: Record<string, unknown> = {};
  for (const column of Object.keys(getTableColumns(listings))) everything[column] = `secret-${column}`;
  return {
    ...everything,
    id: `job-${seq}`,
    reference: 100000 + seq,
    requesterId: `person-${seq % 2}`,
    status: "open",
    origin: "direct",
    title: "Canapé 3 places",
    jobKind: "items",
    pickupCity: "Lyon",
    pickupCountry: "FR",
    dropoffCity: "Nantes",
    dropoffCountry: "FR",
    pickupFrom: new Date("2026-12-10T08:00:00Z"),
    pickupUntil: new Date("2026-12-10T18:00:00Z"),
    isFlexible: false,
    weightKg: 40,
    movingSurfaceM2: null,
    movingVolumeM3: null,
    budgetCents: 12_000,
    expiresAt: FUTURE,
    pickupLat: 45.76,
    pickupLng: 4.83,
    dropoffLat: 47.21,
    dropoffLng: -1.55,
    ...over,
  };
}
const rows = (n: number, over: Record<string, unknown> = {}) => Array.from({ length: n }, () => row(over));

const lyonNantesTrajet = {
  carrierId: "carrier-1",
  originLat: 45.76,
  originLng: 4.83,
  destinationLat: 47.21,
  destinationLng: -1.55,
  radiusKm: 40,
};

beforeEach(() => {
  seq = 0;
  published.mockReset();
  trajets.mockReset();
  trajets.mockResolvedValue([]);
});

describe("corridorsService.list", () => {
  it("lists a corridor only once it clears the bar", async () => {
    published.mockResolvedValue(rows(2) as never);
    expect(await corridorsService.list(NOW)).toEqual([]);
    published.mockResolvedValue(rows(3) as never);
    const [c] = await corridorsService.list(NOW);
    expect(c).toMatchObject({ slug: "lyon-vers-nantes", requests: 3, openNow: 3 });
  });

  it("does not count a request whose expiry has passed as open", async () => {
    published.mockResolvedValue([...rows(3), ...rows(2, { expiresAt: new Date("2026-12-01T00:00:00Z") })] as never);
    const [c] = await corridorsService.list(NOW);
    expect(c.requests).toBe(5);
    expect(c.openNow).toBe(3);
  });

  it("publishes towns and counts and nothing else", async () => {
    published.mockResolvedValue(rows(4) as never);
    const json = JSON.stringify(await corridorsService.list(NOW));
    expect(json).not.toMatch(/secret-|person-|job-|100001|45\.76|4\.83|requesterId/);
  });
});

describe("corridorsService.getBySlug", () => {
  it("is null for a corridor under the bar or unknown", async () => {
    published.mockResolvedValue(rows(2) as never);
    expect(await corridorsService.getBySlug("lyon-vers-nantes", NOW)).toBeNull();
    published.mockResolvedValue(rows(4) as never);
    expect(await corridorsService.getBySlug("lyon-vers-paris", NOW)).toBeNull();
  });

  it("answers with no id, reference, requester, address or pin anywhere", async () => {
    published.mockResolvedValue(rows(6) as never);
    trajets.mockResolvedValue([lyonNantesTrajet] as never);
    const detail = await corridorsService.getBySlug("lyon-vers-nantes", NOW);
    expect(detail).not.toBeNull();
    const json = JSON.stringify(detail);
    expect(json).not.toMatch(/secret-|person-|job-|"id"|"reference"|requesterId|"pickupLat"|"lat"|45\.76|4\.83/);
    expect(detail!.latest).toHaveLength(3);
    expect(Object.keys(detail!.latest[0]).sort()).toEqual(
      [
        "dropoffCity", "dropoffCountry", "isFlexible", "jobKind", "movingSurfaceM2", "movingVolumeM3",
        "pickupCity", "pickupCountry", "pickupFrom", "pickupUntil", "title", "weightKg",
      ].sort()
    );
  });

  it("gives a budget only from five requests", async () => {
    published.mockResolvedValue(rows(4) as never);
    expect((await corridorsService.getBySlug("lyon-vers-nantes", NOW))!.budget).toBeNull();
    published.mockResolvedValue(rows(5) as never);
    expect((await corridorsService.getBySlug("lyon-vers-nantes", NOW))!.budget).toEqual({
      median: 12_000,
      min: 12_000,
      max: 12_000,
    });
  });

  it("counts a carrier whose declared trajet covers the corridor, once however many trajets", async () => {
    published.mockResolvedValue(rows(4) as never);
    trajets.mockResolvedValue([
      lyonNantesTrajet,
      { ...lyonNantesTrajet },
      { ...lyonNantesTrajet, carrierId: "carrier-2", radiusKm: 60 },
      // Bordeaux → Paris does not cover Lyon → Nantes.
      { carrierId: "carrier-3", originLat: 44.84, originLng: -0.58, destinationLat: 48.86, destinationLng: 2.35, radiusKm: 30 },
      // Right way round? Nantes → Lyon drives the opposite direction.
      { carrierId: "carrier-4", originLat: 47.21, originLng: -1.55, destinationLat: 45.76, destinationLng: 4.83, radiusKm: 40 },
    ] as never);
    expect((await corridorsService.getBySlug("lyon-vers-nantes", NOW))!.carriers).toBe(2);
  });

  it("has no carrier count when no request carried a pin", async () => {
    published.mockResolvedValue(rows(4, { pickupLat: null, pickupLng: null }) as never);
    expect((await corridorsService.getBySlug("lyon-vers-nantes", NOW))!.carriers).toBeNull();
  });

  it("links the opposite direction only when it qualifies too", async () => {
    published.mockResolvedValue([...rows(4), ...rows(3, { pickupCity: "Nantes", dropoffCity: "Lyon" })] as never);
    const there = await corridorsService.getBySlug("lyon-vers-nantes", NOW);
    expect(there!.reverse).toMatchObject({ slug: "nantes-vers-lyon", requests: 3 });

    published.mockResolvedValue([...rows(4), ...rows(2, { pickupCity: "Nantes", dropoffCity: "Lyon" })] as never);
    expect((await corridorsService.getBySlug("lyon-vers-nantes", NOW))!.reverse).toBeNull();
  });

  it("shows only open requests of this corridor in the teaser", async () => {
    published.mockResolvedValue([
      ...rows(3),
      row({ status: "completed", title: "Fini" }),
      row({ title: "Autre trajet", dropoffCity: "Brest" }),
    ] as never);
    const { latest } = (await corridorsService.getBySlug("lyon-vers-nantes", NOW))!;
    expect(latest.map((r) => r.title)).not.toContain("Fini");
    expect(latest.map((r) => r.title)).not.toContain("Autre trajet");
  });
});

describe("publicCorridors (the cached face)", () => {
  it("answers an invented address without reading the requests again", async () => {
    published.mockResolvedValue(rows(4) as never);
    expect(await publicCorridors.getBySlug("atlantis-vers-mordor")).toBeNull();
    // One read, for the list that proves the slug is unknown — not one per guess.
    expect(published).toHaveBeenCalledTimes(1);
  });

  it("reads the detail only for a corridor on the list", async () => {
    published.mockResolvedValue(rows(4) as never);
    const detail = await publicCorridors.getBySlug("lyon-vers-nantes");
    expect(detail?.slug).toBe("lyon-vers-nantes");
    expect(published).toHaveBeenCalledTimes(2);
  });
});
