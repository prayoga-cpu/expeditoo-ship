/**
 * Route pages for frequent corridors (docs/specs/corridor_pages_spec.md).
 *
 * Pure and dependency-free: what a town is called, what a corridor's address
 * is, and when there is enough real demand on one to deserve a public page.
 * Every rule here is a unit test; the service only fetches and calls it.
 */

export const DEFAULT_COUNTRY = "FR";

/** Look-back for « demandes sur ce trajet ». */
export const CORRIDOR_WINDOW_MONTHS = 12;

/** The bar for a page to exist (spec §3). */
export const MIN_REQUESTS = 3;
export const MIN_REQUESTERS = 2;
/** Below this many requests no budget figure is shown (spec §1, §4). */
export const MIN_FOR_BUDGET = 5;

/** The hub and the sitemap never list more than this many pages. */
export const MAX_CORRIDORS = 200;

/** Statuses that mean « a request was really published » (spec §3). */
export const PUBLISHED_STATUSES = [
  "open",
  "awarded",
  "in_progress",
  "completed",
  "expired",
] as const;

// ========================================
// Towns
// ========================================

const ARRONDISSEMENT = /^(\d{1,5}|\d{1,2}(e|er|eme|ème|è))$/;
const NOISE = new Set(["cedex", "arrondissement", "arr"]);
const SAINTS: Record<string, string> = { st: "saint", ste: "sainte" };

/**
 * A town's identity: « Lyon 3ème », « LYON » and « Lyon (69003) » are one town,
 * « St Étienne » and « Saint-Étienne » too. Empty when nothing identifiable is
 * left (a postal code typed alone).
 */
export function cityKey(raw: string): string {
  const tokens = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .filter((token) => !ARRONDISSEMENT.test(token) && !NOISE.has(token))
    .map((token) => SAINTS[token] ?? token);
  return tokens.join(" ");
}

/** One end of a corridor: the town's key plus its country. */
export interface Endpoint {
  key: string;
  country: string;
}

const endpointSlug = ({ key, country }: Endpoint) =>
  key.replace(/ /g, "-") + (country === DEFAULT_COUNTRY ? "" : `-${country.toLowerCase()}`);

/**
 * `lyon-vers-nantes`. Never parsed back: a lookup compares it with the slug of
 * every corridor, so a town called « Vers-Pont-du-Gard » cannot be misread.
 */
export function corridorSlug(from: Endpoint, to: Endpoint): string {
  return `${endpointSlug(from)}-vers-${endpointSlug(to)}`;
}

/** Most frequent spelling, title-cased when it was typed all in one case. */
export function displayName(spellings: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const raw of spellings) {
    const name = raw.trim().replace(/\s+/g, " ");
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [""];
  const mixed = best !== best.toLowerCase() && best !== best.toUpperCase();
  if (mixed) return best;
  return best.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase());
}

// ========================================
// Aggregation
// ========================================

/** What the aggregation reads of a request — nothing that identifies a person. */
export interface RequestFact {
  requesterId: string;
  status: string;
  origin: string;
  pickupCity: string;
  pickupCountry: string;
  dropoffCity: string;
  dropoffCountry: string;
  budgetCents: number;
  pickupLat: number | null;
  pickupLng: number | null;
  dropoffLat: number | null;
  dropoffLng: number | null;
  /** Open and not yet past `expires_at`, decided by the caller's clock. */
  openNow: boolean;
}

export interface CorridorAggregate {
  slug: string;
  from: Endpoint & { name: string };
  to: Endpoint & { name: string };
  requests: number;
  requesters: number;
  openNow: number;
  budgets: number[];
  /** Mean pin of each end over the requests that carry one; null if none. */
  fromPin: { lat: number; lng: number } | null;
  toPin: { lat: number; lng: number } | null;
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

function pin(points: Array<[number | null, number | null]>) {
  const valid = points.filter((p): p is [number, number] => p[0] !== null && p[1] !== null);
  return valid.length
    ? { lat: mean(valid.map((p) => p[0])), lng: mean(valid.map((p) => p[1])) }
    : null;
}

/**
 * Every corridor with real demand: published **direct** requests only (an
 * escalated job belongs to one system account and says nothing about demand),
 * grouped by direction, and kept when they clear the bar (spec §3). The two
 * ends of a request that name the same town are not a corridor.
 */
export function aggregateCorridors(facts: readonly RequestFact[]): CorridorAggregate[] {
  const groups = new Map<string, RequestFact[]>();
  const endpoints = new Map<string, { from: Endpoint; to: Endpoint }>();

  for (const fact of facts) {
    if (fact.origin !== "direct") continue;
    if (!(PUBLISHED_STATUSES as readonly string[]).includes(fact.status)) continue;
    const from = { key: cityKey(fact.pickupCity), country: fact.pickupCountry || DEFAULT_COUNTRY };
    const to = { key: cityKey(fact.dropoffCity), country: fact.dropoffCountry || DEFAULT_COUNTRY };
    if (!from.key || !to.key) continue;
    if (from.key === to.key && from.country === to.country) continue;
    const slug = corridorSlug(from, to);
    groups.set(slug, [...(groups.get(slug) ?? []), fact]);
    endpoints.set(slug, { from, to });
  }

  const corridors: CorridorAggregate[] = [];
  for (const [slug, rows] of groups) {
    const requesters = new Set(rows.map((r) => r.requesterId)).size;
    if (rows.length < MIN_REQUESTS || requesters < MIN_REQUESTERS) continue;
    const { from, to } = endpoints.get(slug)!;
    corridors.push({
      slug,
      from: { ...from, name: displayName(rows.map((r) => r.pickupCity)) },
      to: { ...to, name: displayName(rows.map((r) => r.dropoffCity)) },
      requests: rows.length,
      requesters,
      openNow: rows.filter((r) => r.openNow).length,
      budgets: rows.map((r) => r.budgetCents),
      fromPin: pin(rows.map((r) => [r.pickupLat, r.pickupLng])),
      toPin: pin(rows.map((r) => [r.dropoffLat, r.dropoffLng])),
    });
  }

  // Busiest first; the slug settles ties so the order is stable between renders.
  return corridors
    .sort((a, b) => b.requests - a.requests || a.slug.localeCompare(b.slug))
    .slice(0, MAX_CORRIDORS);
}

/** Median in cents; the middle pair is averaged and rounded to a whole cent. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** `{ median, min, max }` in cents, or null when too few requests to say (spec §4). */
export function budgetSummary(budgets: readonly number[]) {
  if (budgets.length < MIN_FOR_BUDGET) return null;
  return {
    median: median(budgets)!,
    min: Math.min(...budgets),
    max: Math.max(...budgets),
  };
}
