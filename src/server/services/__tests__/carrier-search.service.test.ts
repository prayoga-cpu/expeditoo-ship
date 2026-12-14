import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MatchCandidateRow } from "@/server/dal/carrier-routes.dal";

// Covers docs/specs/carrier_search_spec.md §8. The DAL and the geocoder are
// mocked; `matchRoute` runs for real, as in the job tab's own suite.

const dal = vi.hoisted(() => ({ findMatchCandidates: vi.fn() }));
const messages = vi.hoisted(() => ({ sendMessage: vi.fn() }));
const pins = vi.hoisted(() => ({ locate: vi.fn() }));

vi.mock("@/server/dal/carrier-routes.dal", () => ({ carrierRoutesDal: dal }));
vi.mock("@/server/dal/listings.dal", () => ({ listingsDal: { getById: vi.fn() } }));
vi.mock("@/server/services/messages.service", () => ({ messagesService: messages }));
vi.mock("@/server/services/user.service", () => ({ hasAnyRole: vi.fn() }));
vi.mock("@/server/services/listing-pins.service", () => pins);

import { carrierSearchService, searchWindow } from "../carrier-search.service";

const BORDEAUX = { lat: 44.84, lng: -0.58 };
const PARIS = { lat: 48.86, lng: 2.35 };
const ANGOULEME = { lat: 45.65, lng: 0.16 };
const ORLEANS = { lat: 47.9, lng: 1.9 };
// 2026-09-01 is a Tuesday; so is the 8th.
const NOW = new Date(2026, 8, 1, 9, 0);
const TUESDAY = 2;

const candidate = (over: Partial<MatchCandidateRow> & { routeId: string; carrierId: string }) =>
  ({
    userId: `${over.carrierId}-user`,
    userName: "Faissal B.",
    waypoints: [],
    userImage: null,
    averageRating: 4,
    totalRatings: 3,
    legalForm: null,
    kind: "recurring",
    daysOfWeek: [TUESDAY],
    validFrom: null,
    validUntil: null,
    originCity: "Bordeaux",
    originLat: BORDEAUX.lat,
    originLng: BORDEAUX.lng,
    destinationCity: "Paris",
    destinationLat: PARIS.lat,
    destinationLng: PARIS.lng,
    radiusKm: 100,
    capacityKg: 800,
    capacitySize: null,
    dates: [],
    // A private column the projection must drop (§3).
    siret: "81234567800017",
    ...over,
  }) as MatchCandidateRow;

const QUERY = { from: "Angoulême", to: "Orléans", date: "2026-09-08" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
  pins.locate.mockImplementation(async (_a, _p, city: string) =>
    city === "Angoulême" ? ANGOULEME : city === "Orléans" ? ORLEANS : null
  );
  dal.findMatchCandidates.mockResolvedValue([candidate({ routeId: "r1", carrierId: "c1" })]);
  messages.sendMessage.mockResolvedValue({ conversationId: "conv-1" });
});
afterEach(() => vi.useRealTimers());

describe("searchWindow", () => {
  it("is the day, 06:00 to 22:00, when a day is named", () => {
    const w = searchWindow("2026-09-08", NOW);
    expect(w.pickupFrom).toEqual(new Date(2026, 8, 8, 6, 0));
    expect(w.pickupUntil).toEqual(new Date(2026, 8, 8, 22, 0));
  });

  it("is the next thirty days when no day is named", () => {
    const w = searchWindow(undefined, NOW);
    expect(w.pickupFrom).toEqual(NOW);
    expect(w.pickupUntil.getDate()).toBe(1);
    expect(w.pickupUntil.getMonth()).toBe(9);
  });

  it("refuses a day already gone, and accepts today", () => {
    expect(() => searchWindow("2026-08-31", NOW)).toThrow(/DATE_IN_PAST/);
    expect(() => searchWindow("2026-09-01", NOW)).not.toThrow();
  });
});

describe("carrierSearchService.search", () => {
  it("finds the driver whose trajet covers the two towns on that day", async () => {
    const result = await carrierSearchService.search("viewer", QUERY);
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ matchId: "r1", originCity: "Bordeaux" });
  });

  it("returns the public fields only: no siret, no user id, no coordinates", async () => {
    const [item] = (await carrierSearchService.search("viewer", QUERY)).items;
    const keys = Object.keys(item).sort();
    expect(keys).toEqual(
      [
        "avatarUrl",
        "destinationCity",
        "detourKm",
        "displayName",
        "legalForm",
        "matchId",
        "nextRuns",
        "originCity",
        "rating",
        "reviewCount",
        "tailLift",
        "vehicleType",
      ].sort()
    );
    expect(JSON.stringify(item)).not.toContain("81234567800017");
    expect(JSON.stringify(item)).not.toContain("c1-user");
  });

  it("finds nobody on a day the trajet does not run", async () => {
    // Wednesday the 9th: the trajet runs on Tuesdays only.
    const result = await carrierSearchService.search("viewer", { ...QUERY, date: "2026-09-09" });
    expect(result.items).toEqual([]);
  });

  it("drops the searcher from their own results", async () => {
    const result = await carrierSearchService.search("c1-user", QUERY);
    expect(result.items).toEqual([]);
  });

  it("asks the prefilter for a load of no weight, so capacity never hides a driver", async () => {
    await carrierSearchService.search("viewer", QUERY);
    expect(dal.findMatchCandidates.mock.calls[0][0]).toMatchObject({ weightKg: 0 });
  });

  it("says which town it cannot find", async () => {
    await expect(
      carrierSearchService.search("viewer", { ...QUERY, from: "Nulle part" })
    ).rejects.toMatchObject({ code: "FROM_NOT_FOUND", status: 422 });
    await expect(
      carrierSearchService.search("viewer", { ...QUERY, to: "Nulle part" })
    ).rejects.toMatchObject({ code: "TO_NOT_FOUND", status: 422 });
  });

  it("searches each town in France unless a country is given", async () => {
    await carrierSearchService.search("viewer", QUERY);
    expect(pins.locate).toHaveBeenCalledWith(null, null, "Angoulême", "FR");
    await carrierSearchService.search("viewer", { ...QUERY, toCountry: "BE" });
    expect(pins.locate).toHaveBeenCalledWith(null, null, "Orléans", "BE");
  });
});

describe("carrierSearchService.contact", () => {
  it("opens a plain thread with the carrier behind a returned matchId", async () => {
    const result = await carrierSearchService.contact("viewer", { ...QUERY, matchId: "r1" });
    expect(result).toEqual({ conversationId: "conv-1" });
    const [sender, input] = messages.sendMessage.mock.calls[0];
    expect(sender).toBe("viewer");
    expect(input.recipientId).toBe("c1-user");
    // No listing: the thread moves no money (spec §4).
    expect(input.listingId).toBeUndefined();
    expect(input.content).toContain("Angoulême");
    expect(input.content).toContain("Orléans");
  });

  it("refuses a matchId the search does not return — the endpoint is no directory", async () => {
    await expect(
      carrierSearchService.contact("viewer", { ...QUERY, matchId: "not-a-match" })
    ).rejects.toMatchObject({ code: "MATCH_NOT_FOUND", status: 404 });
    expect(messages.sendMessage).not.toHaveBeenCalled();
  });

  it("refuses a real matchId asked about a trip that driver does not make", async () => {
    await expect(
      carrierSearchService.contact("viewer", { ...QUERY, date: "2026-09-09", matchId: "r1" })
    ).rejects.toMatchObject({ code: "MATCH_NOT_FOUND" });
    expect(messages.sendMessage).not.toHaveBeenCalled();
  });
});

// V15: the two optional filters on a search.
describe("carrierSearchService.search, vehicle filters", () => {
  const two = () => {
    dal.findMatchCandidates.mockResolvedValue([
      candidate({ routeId: "van", carrierId: "c1", vehicleType: "van", tailLift: true } as never),
      candidate({ routeId: "car", carrierId: "c2", vehicleType: "berline", tailLift: false } as never),
      candidate({ routeId: "none", carrierId: "c3" }),
    ]);
  };

  it("narrows to one type and drops a trip that stated none", async () => {
    two();
    const result = await carrierSearchService.search("searcher", { ...QUERY, vehicleType: "van" });
    expect(result.items.map((m) => m.matchId)).toEqual(["van"]);
  });

  it("narrows to a tail lift", async () => {
    two();
    const result = await carrierSearchService.search("searcher", { ...QUERY, tailLift: true });
    expect(result.items.map((m) => m.matchId)).toEqual(["van"]);
  });

  it("answers every match with no filter, and shows the type and lift on a card", async () => {
    two();
    const result = await carrierSearchService.search("searcher", QUERY);
    expect(result.items).toHaveLength(3);
    const van = result.items.find((m) => m.matchId === "van");
    expect(van).toMatchObject({ vehicleType: "van", tailLift: true });
    expect(van).not.toHaveProperty("driverCount");
  });
});
