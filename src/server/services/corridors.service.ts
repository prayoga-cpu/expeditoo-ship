import { unstable_cache } from "next/cache";
import { corridorsDal } from "@/server/dal/corridors.dal";
import {
  aggregateCorridors,
  budgetSummary,
  cityKey,
  CORRIDOR_WINDOW_MONTHS,
  type CorridorAggregate,
  type RequestFact,
} from "@/lib/corridors";
import { corridorPath, isOnPath } from "@/lib/route-corridor";
import {
  corridorDetailSchema,
  corridorRequestSchema,
  corridorSummarySchema,
  type CorridorDetail,
  type CorridorSummary,
} from "@/server/dto/corridors.dto";
import { toListingView } from "@/server/services/listing-view";

/**
 * The route pages (docs/specs/corridor_pages_spec.md).
 *
 * No viewer: nobody is asked who they are, so the answer is the same for
 * everyone and the CDN may keep it for an hour. What reaches the schemas is an
 * aggregate or the `public` projection of a request; the schemas are narrower
 * still, and `z.object` drops every key they do not name.
 */

type PublishedRow = Awaited<ReturnType<typeof corridorsDal.publishedSince>>[number];

const monthsBefore = (now: Date, months: number) => {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
};

const toFact = (row: PublishedRow, now: Date): RequestFact => ({
  requesterId: row.requesterId,
  status: row.status,
  origin: row.origin,
  pickupCity: row.pickupCity,
  pickupCountry: row.pickupCountry,
  dropoffCity: row.dropoffCity,
  dropoffCountry: row.dropoffCountry,
  budgetCents: row.budgetCents,
  pickupLat: row.pickupLat,
  pickupLng: row.pickupLng,
  dropoffLat: row.dropoffLat,
  dropoffLng: row.dropoffLng,
  // The board's own « open » rule: the expiry cron may not have reached it yet.
  openNow: row.status === "open" && row.expiresAt >= now,
});

const summary = (corridor: CorridorAggregate): CorridorSummary =>
  corridorSummarySchema.parse({
    slug: corridor.slug,
    from: { name: corridor.from.name, country: corridor.from.country },
    to: { name: corridor.to.name, country: corridor.to.country },
    requests: corridor.requests,
    openNow: corridor.openNow,
  });

async function load(now: Date) {
  const rows = await corridorsDal.publishedSince(monthsBefore(now, CORRIDOR_WINDOW_MONTHS));
  return { rows, corridors: aggregateCorridors(rows.map((row) => toFact(row, now))) };
}

/** Carriers with a declared, discoverable trajet that covers both ends. */
async function countCarriers(corridor: CorridorAggregate, now: Date): Promise<number | null> {
  if (!corridor.fromPin || !corridor.toPin) return null;
  const trajets = await corridorsDal.discoverableTrajets(now);
  const covering = new Set<string>();
  for (const trajet of trajets) {
    const path = corridorPath([
      { lat: trajet.originLat, lng: trajet.originLng },
      { lat: trajet.destinationLat, lng: trajet.destinationLng },
    ]);
    if (isOnPath(path, corridor.fromPin, corridor.toPin, trajet.radiusKm)) {
      covering.add(trajet.carrierId);
    }
  }
  return covering.size;
}

/** The newest open requests on this corridor, through the `public` projection. */
function latestOpen(rows: PublishedRow[], corridor: CorridorAggregate, now: Date) {
  return rows
    .filter(
      (row) =>
        toFact(row, now).openNow &&
        cityKey(row.pickupCity) === corridor.from.key &&
        row.pickupCountry === corridor.from.country &&
        cityKey(row.dropoffCity) === corridor.to.key &&
        row.dropoffCountry === corridor.to.country
    )
    .slice(0, 3)
    .map((row) => corridorRequestSchema.parse(toListingView({ ...row }, "public")));
}

export const corridorsService = {
  /** Every corridor that clears the bar, busiest first — the hub and the sitemap. */
  async list(now: Date = new Date()): Promise<CorridorSummary[]> {
    const { corridors } = await load(now);
    return corridors.map(summary);
  },

  /** One corridor by its address, or null when it does not (yet) clear the bar. */
  async getBySlug(slug: string, now: Date = new Date()): Promise<CorridorDetail | null> {
    const { rows, corridors } = await load(now);
    const corridor = corridors.find((candidate) => candidate.slug === slug);
    if (!corridor) return null;

    const reverse = corridors.find(
      (candidate) =>
        candidate.from.key === corridor.to.key &&
        candidate.from.country === corridor.to.country &&
        candidate.to.key === corridor.from.key &&
        candidate.to.country === corridor.from.country
    );

    return corridorDetailSchema.parse({
      ...summary(corridor),
      budget: budgetSummary(corridor.budgets),
      carriers: await countCarriers(corridor, now),
      latest: latestOpen(rows, corridor, now),
      reverse: reverse ? summary(reverse) : null,
    });
  },
};

// ========================================
// The public face: cached
// ========================================

const REVALIDATE_SECONDS = 3600;

const cachedList = unstable_cache(() => corridorsService.list(), ["corridors:list"], {
  revalidate: REVALIDATE_SECONDS,
});

const cachedDetail = (slug: string) =>
  unstable_cache(() => corridorsService.getBySlug(slug), ["corridors:detail", slug], {
    revalidate: REVALIDATE_SECONDS,
  })();

/**
 * What the public pages and the sitemap call. Every route in this app renders
 * on demand (the root layout reads the request), so `export const revalidate`
 * on a page caches nothing: without this each visit — each crawler hit — would
 * read twelve months of requests. One shared hour-long cache serves them all.
 * A slug that is not on the cached list is answered `null` **without** a read,
 * so inventing addresses costs nothing and the detail cache holds at most the
 * `MAX_CORRIDORS` real ones.
 */
export const publicCorridors = {
  list: () => cachedList(),

  async getBySlug(slug: string): Promise<CorridorDetail | null> {
    const known = await cachedList();
    return known.some((corridor) => corridor.slug === slug) ? cachedDetail(slug) : null;
  },
};
