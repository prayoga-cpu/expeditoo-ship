import {
  carrierRoutesDal,
  type MatchCandidateRow,
} from "@/server/dal/carrier-routes.dal";
import { messagesService } from "@/server/services/messages.service";
import { locate } from "@/server/services/listing-pins.service";
import {
  rank,
  toMatch,
  type RankedMatch,
} from "@/server/services/carrier-discovery.service";
import type { CarrierMatchList } from "@/server/dto/carrier-discovery.dto";
import type {
  CarrierSearchContactInput,
  CarrierSearchInput,
} from "@/server/dto/carrier-search.dto";
import {
  MAX_MATCHES,
  MAX_MATCH_CANDIDATES,
  matchRoute,
  type MatchTarget,
} from "@/lib/route-match";

// ========================================
// Carrier Search Service (V21)
// ========================================
// « Who drives from A to B? » asked without a request. It is the discovery
// service's question with a virtual job: two towns and a day instead of a
// listing. The consent gate is unchanged (`is_discoverable`, approved and
// un-banned carriers only), the projection is the same nine fields, and
// contact is authorised the same way — the search is re-run and a `matchId`
// it does not return is refused, so this is not a carrier directory
// (carrier_search_spec.md §3).

const SEARCH_DAYS_AHEAD = 30;
/** A day trip: the load is collected between these hours (06:00–22:00). */
const DAY_START_HOUR = 6;
const DAY_END_HOUR = 22;

export class CarrierSearchError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
    this.name = "CarrierSearchError";
  }
}

const err = (code: string, status: number) => new CarrierSearchError(code, status);

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

function parseDay(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** The window the search asks about, as the matcher reads a job's window. */
export function searchWindow(date: string | undefined, now: Date) {
  const today = startOfDay(now);
  if (!date) {
    const end = new Date(today);
    end.setDate(end.getDate() + SEARCH_DAYS_AHEAD);
    end.setHours(23, 59, 59, 0);
    return { windowStart: today, pickupFrom: now, pickupUntil: end };
  }
  const day = parseDay(date);
  if (day < today) throw err("DATE_IN_PAST", 422);
  const from = new Date(day);
  from.setHours(DAY_START_HOUR, 0, 0, 0);
  const until = new Date(day);
  until.setHours(DAY_END_HOUR, 0, 0, 0);
  return { windowStart: day, pickupFrom: from, pickupUntil: until };
}

async function pin(town: string, country: string | undefined, code: string) {
  const point = await locate(null, null, town, country ?? "FR");
  if (!point) throw err(code, 422);
  return point;
}

async function matchesFor(
  viewerId: string,
  query: CarrierSearchInput
): Promise<RankedMatch[]> {
  const now = new Date();
  const window = searchWindow(query.date, now);
  const [pickup, dropoff] = await Promise.all([
    pin(query.from, query.fromCountry, "FROM_NOT_FOUND"),
    pin(query.to, query.toCountry, "TO_NOT_FOUND"),
  ]);

  // Weight 0: a search names no load, so capacity never excludes a driver.
  const job: MatchTarget = {
    pickup,
    dropoff,
    pickupFrom: window.pickupFrom,
    pickupUntil: window.pickupUntil,
    weightKg: 0,
  };

  const candidates: MatchCandidateRow[] = await carrierRoutesDal.findMatchCandidates(
    {
      pickup,
      dropoff,
      weightKg: 0,
      windowStart: window.windowStart,
      windowEnd: window.pickupUntil,
    },
    MAX_MATCH_CANDIDATES
  );

  // The searcher is dropped from their own results, for the reason the job's
  // tab does it: a card offering to introduce someone to themselves.
  return candidates
    .filter((row) => row.userId !== viewerId)
    // V15: the two optional filters. A trip that stated no type is out of a
    // search for a type — « not stated » never matches a claim.
    .filter((row) => !query.vehicleType || row.vehicleType === query.vehicleType)
    .filter((row) => !query.tailLift || row.tailLift === true)
    .map((row) => ({ row, match: matchRoute(row, job, now) }))
    .filter((entry): entry is RankedMatch => entry.match !== null);
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

/** The searcher's own first line; French, like the job lane's. */
function openingMessage(query: CarrierSearchInput) {
  const when = query.date ? ` le ${dayFormat.format(parseDay(query.date))}` : "";
  return (
    `Bonjour, je cherche un transporteur de ${query.from} à ${query.to}${when}. ` +
    `Seriez-vous disponible ?`
  );
}

export const carrierSearchService = {
  async search(userId: string, query: CarrierSearchInput): Promise<CarrierMatchList> {
    const ranked = rank(await matchesFor(userId, query));
    return { items: ranked.slice(0, MAX_MATCHES).map(toMatch), total: ranked.length };
  },

  /**
   * Opens a thread with one carrier. There is no listing, so the thread is a
   * plain conversation: a price sent in it is a standalone quote that moves no
   * money, which is what the thread-offer lane does off a job.
   */
  async contact(userId: string, input: CarrierSearchContactInput) {
    const { matchId, ...query } = input;
    const found = (await matchesFor(userId, query)).find(
      (entry) => entry.row.routeId === matchId
    );
    if (!found) throw err("MATCH_NOT_FOUND", 404);

    const { conversationId } = await messagesService.sendMessage(userId, {
      recipientId: found.row.userId,
      content: openingMessage(query),
    });
    if (!conversationId) throw err("CONTACT_FAILED", 500);
    return { conversationId };
  },
};
