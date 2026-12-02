import { countryName } from "@/lib/countries";
import { DEFAULT_COUNTRY } from "@/lib/corridors";
import type { CorridorDetail, CorridorSummary } from "@/server/dto/corridors.dto";

/**
 * What a route page says, as pure functions (docs/specs/corridor_pages_spec.md
 * §1, §5). French only: the pages are for French search. Every sentence is
 * built from a number the service returned and is silent when there is none.
 */
type Town = { name: string; country: string };

/** « Lyon », or « Bruxelles (Belgique) » when it is not in France. */
export function townLabel(town: Town): string {
  return town.country === DEFAULT_COUNTRY ? town.name : `${town.name} (${countryName(town.country, "fr")})`;
}

export const routeLabel = (c: Pick<CorridorSummary, "from" | "to">) => `${townLabel(c.from)} → ${townLabel(c.to)}`;

export function euros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export function corridorTitle(c: Pick<CorridorSummary, "from" | "to">): string {
  return `Transport ${routeLabel(c)} : demandes et transporteurs`;
}

/** Real counts only. A result cuts a long one; the counts come first for that reason. */
export function corridorDescription(c: CorridorDetail): string {
  const parts = [`${plural(c.requests, "demande publiée", "demandes publiées")} sur ${routeLabel(c)} ces 12 derniers mois`];
  if (c.budget) parts.push(`budget médian ${euros(c.budget.median)}`);
  if (c.carriers) parts.push(plural(c.carriers, "transporteur déclare ce trajet", "transporteurs déclarent ce trajet"));
  return `${parts.join(", ")}. Publiez la vôtre gratuitement, payez à l'acceptation d'une offre.`;
}

/** `/create?from=&to=` — the landing search card's contract. */
export function postHref(c: Pick<CorridorSummary, "from" | "to">): string {
  const params = new URLSearchParams({ from: c.from.name, to: c.to.name });
  return `/create?${params.toString()}`;
}

export const corridorPath = (slug: string) => `/transport/${slug}`;

/** The hub's groups: by departure town, busiest town first, A → Z within a tie. */
export function groupByDeparture(corridors: readonly CorridorSummary[]) {
  const groups = new Map<string, { from: Town; corridors: CorridorSummary[]; requests: number }>();
  for (const c of corridors) {
    const key = townLabel(c.from);
    const group = groups.get(key) ?? { from: c.from, corridors: [], requests: 0 };
    group.corridors.push(c);
    group.requests += c.requests;
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.requests - a.requests || townLabel(a.from).localeCompare(townLabel(b.from), "fr")
  );
}

export { plural };
