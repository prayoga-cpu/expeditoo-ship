import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/dal/favourites.dal", () => ({ favouritesDal: {} }));
vi.mock("@/server/services/account-policy", () => ({
  isSystemAccount: (id: string) => id === "system",
}));

import { favouritesService } from "../favourites.service";
import { favouritesDal } from "@/server/dal/favourites.dal";

/** favourites_spec.md — a shared run is the authorisation. */

const ME = { userId: "me" };

const listRow = (over: Record<string, unknown> = {}) => ({
  id: "fav-1",
  kind: "carrier",
  createdAt: new Date(),
  personId: "carrier-1",
  name: "Trans Lyon",
  image: null,
  userRating: 0,
  carrierRating: 4.6,
  carrierRatings: 12,
  ...over,
});

const run = (from: string, to: string, personId = "carrier-1") => ({
  personId,
  from,
  to,
  deliveredAt: new Date(),
});

const codeFrom = async (action: () => Promise<unknown>) => {
  try {
    await action();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return undefined;
};

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(favouritesDal, {
    sharedRuns: vi.fn().mockResolvedValue(1),
    find: vi.fn().mockResolvedValue(undefined),
    add: vi.fn().mockResolvedValue({ id: "fav-1" }),
    remove: vi.fn().mockResolvedValue(true),
    list: vi.fn().mockResolvedValue([listRow()]),
    routesTogether: vi.fn().mockResolvedValue([]),
  });
});

describe("favouritesService.add", () => {
  it("keeps someone the viewer shared a run with", async () => {
    expect(await favouritesService.add(ME, { userId: "carrier-1", kind: "carrier" })).toEqual({
      favouriteId: "fav-1",
      canAdd: true,
    });
    expect(favouritesDal.sharedRuns).toHaveBeenCalledWith("me", "carrier-1", "carrier");
  });

  it("refuses someone they never worked with, and writes nothing", async () => {
    vi.mocked(favouritesDal.sharedRuns).mockResolvedValue(0);

    expect(
      await codeFrom(() => favouritesService.add(ME, { userId: "stranger", kind: "carrier" }))
    ).toBe("NO_SHARED_JOB");
    expect(favouritesDal.add).not.toHaveBeenCalled();
  });

  it("refuses the viewer themselves and the Expedion system account", async () => {
    expect(await codeFrom(() => favouritesService.add(ME, { userId: "me", kind: "carrier" }))).toBe(
      "FAVOURITE_NOT_AVAILABLE"
    );
    expect(
      await codeFrom(() => favouritesService.add(ME, { userId: "system", kind: "requester" }))
    ).toBe("FAVOURITE_NOT_AVAILABLE");
    expect(favouritesDal.sharedRuns).not.toHaveBeenCalled();
  });

  it("refuses a kind it does not know", async () => {
    await expect(
      favouritesService.add(ME, { userId: "carrier-1", kind: "friend" })
    ).rejects.toBeDefined();
  });
});

describe("favouritesService.status", () => {
  it("says kept when a row exists, without counting runs", async () => {
    vi.mocked(favouritesDal.find).mockResolvedValue({ id: "fav-9" } as never);

    expect(await favouritesService.status(ME, "carrier-1", "carrier")).toEqual({
      favouriteId: "fav-9",
      canAdd: true,
    });
    expect(favouritesDal.sharedRuns).not.toHaveBeenCalled();
  });

  it("offers the button only after a shared run", async () => {
    expect(await favouritesService.status(ME, "carrier-1", "carrier")).toEqual({
      favouriteId: null,
      canAdd: true,
    });
    vi.mocked(favouritesDal.sharedRuns).mockResolvedValue(0);
    expect(await favouritesService.status(ME, "carrier-1", "carrier")).toEqual({
      favouriteId: null,
      canAdd: false,
    });
  });

  it("never offers the system account as a requester", async () => {
    expect(await favouritesService.status(ME, "system", "requester")).toEqual({
      favouriteId: null,
      canAdd: false,
    });
    expect(favouritesDal.find).not.toHaveBeenCalled();
  });
});

describe("favouritesService.remove", () => {
  it("answers 404 for a row that is not the viewer's", async () => {
    vi.mocked(favouritesDal.remove).mockResolvedValue(false);
    expect(await codeFrom(() => favouritesService.remove(ME, "someone-elses"))).toBe(
      "FAVOURITE_NOT_FOUND"
    );
    expect(favouritesDal.remove).toHaveBeenCalledWith("me", "someone-elses");
  });
});

describe("favouritesService.list", () => {
  it("shows a carrier's rating, the runs together and each trajet once, five at most", async () => {
    vi.mocked(favouritesDal.routesTogether).mockResolvedValue([
      run("Paris", "Lyon"),
      run("Paris", "Lyon"),
      run("Lyon", "Nice"),
      run("Lille", "Paris"),
      run("Nantes", "Brest"),
      run("Dijon", "Metz"),
      run("Caen", "Rouen"),
      run("Elsewhere", "Else", "carrier-2"),
    ]);

    const [view] = await favouritesService.list(ME, "carrier");

    expect(view).toMatchObject({
      id: "fav-1",
      person: { id: "carrier-1", name: "Trans Lyon", image: null },
      rating: 4.6,
      ratingCount: 12,
      jobsTogether: 7,
    });
    expect(view.routes).toHaveLength(5);
    expect(view.routes[0]).toEqual({ from: "Paris", to: "Lyon" });
    expect(Object.keys(view).sort()).toEqual(
      ["id", "jobsTogether", "kind", "person", "rating", "ratingCount", "routes"].sort()
    );
  });

  it("reads a requester's own rating, and never shows a zero as a rating", async () => {
    vi.mocked(favouritesDal.list).mockResolvedValue([
      listRow({ kind: "requester", personId: "req-1", userRating: 0, carrierRating: null }),
    ] as never);

    const [view] = await favouritesService.list(ME, "requester");

    expect(view.rating).toBeNull();
    expect(view.ratingCount).toBeNull();
  });
});
