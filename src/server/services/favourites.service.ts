import { favouritesDal } from "@/server/dal/favourites.dal";
import { isSystemAccount } from "@/server/services/account-policy";
import type { Viewer } from "@/server/services/shipment-access";
import type { FavouriteKind } from "@/db/schema/favourites";
import {
  FAVOURITE_ROUTES_SHOWN,
  addFavouriteSchema,
  type FavouriteStatus,
  type FavouriteView,
} from "@/server/dto/favourites.dto";

/**
 * Favourites (docs/specs/favourites_spec.md): a requester keeps the carriers
 * they worked with, a carrier the requesters they worked for.
 *
 * **A shared run is the authorisation.** Nobody is kept from a search, an
 * offer or a thread: only someone the viewer already met on a run that was
 * not cancelled. That is what keeps this from being a directory of people,
 * and why a row may show the towns of those runs — both sides were there.
 */

export class FavouriteError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string
  ) {
    super(message ?? code);
    this.name = "FavouriteError";
  }
}

const err = (code: string, status: number) => new FavouriteError(code, status);

/** May this person be kept at all, whatever the runs say? */
function keepable(viewerId: string, otherId: string, kind: FavouriteKind): boolean {
  if (viewerId === otherId) return false;
  // Every escalated job is owned by the Expedion system account: keeping it
  // would « favourite » every client of that product at once.
  return !(kind === "requester" && isSystemAccount(otherId));
}

type Row = Awaited<ReturnType<typeof favouritesDal.list>>[number];
type RouteRow = Awaited<ReturnType<typeof favouritesDal.routesTogether>>[number];

function toView(row: Row, runs: RouteRow[]): FavouriteView {
  const seen = new Set<string>();
  const routes: FavouriteView["routes"] = [];
  for (const run of runs) {
    const key = `${run.from}→${run.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (routes.length < FAVOURITE_ROUTES_SHOWN) routes.push({ from: run.from, to: run.to });
  }
  const asCarrier = row.kind === "carrier";
  const ratingCount = asCarrier ? (row.carrierRatings ?? 0) : null;
  const rating = asCarrier ? row.carrierRating : row.userRating;
  return {
    id: row.id,
    kind: row.kind,
    person: { id: row.personId, name: row.name, image: row.image },
    // A zero is « never rated », not a rating of nought.
    rating: rating && rating > 0 ? rating : null,
    ratingCount,
    jobsTogether: runs.length,
    routes,
  };
}

export const favouritesService = {
  async list(viewer: Viewer, kind: FavouriteKind): Promise<FavouriteView[]> {
    const rows = await favouritesDal.list(viewer.userId, kind);
    const runs = await favouritesDal.routesTogether(
      viewer.userId,
      rows.map((row) => row.personId),
      kind
    );
    return rows.map((row) =>
      toView(
        row,
        runs.filter((run) => run.personId === row.personId)
      )
    );
  },

  /** For the button on a run: kept already, and may it be offered at all. */
  async status(viewer: Viewer, otherId: string, kind: FavouriteKind): Promise<FavouriteStatus> {
    if (!keepable(viewer.userId, otherId, kind)) return { favouriteId: null, canAdd: false };
    const existing = await favouritesDal.find(viewer.userId, otherId, kind);
    if (existing) return { favouriteId: existing.id, canAdd: true };
    const shared = await favouritesDal.sharedRuns(viewer.userId, otherId, kind);
    return { favouriteId: null, canAdd: shared > 0 };
  },

  async add(viewer: Viewer, input: unknown): Promise<FavouriteStatus> {
    const { userId: otherId, kind } = addFavouriteSchema.parse(input);
    if (!keepable(viewer.userId, otherId, kind)) throw err("FAVOURITE_NOT_AVAILABLE", 409);
    const shared = await favouritesDal.sharedRuns(viewer.userId, otherId, kind);
    if (shared === 0) throw err("NO_SHARED_JOB", 409);
    const row = await favouritesDal.add(viewer.userId, otherId, kind);
    return { favouriteId: row?.id ?? null, canAdd: true };
  },

  /** Someone else's row answers 404, like one that never existed. */
  async remove(viewer: Viewer, id: string) {
    const removed = await favouritesDal.remove(viewer.userId, id);
    if (!removed) throw err("FAVOURITE_NOT_FOUND", 404);
  },
};
