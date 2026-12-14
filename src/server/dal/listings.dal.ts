import { nanoid } from "nanoid";
import { URGENT_WITHIN_HOURS } from "@/lib/urgency";
import { db } from "@/db";
import {
  categories,
  listings,
  photos,
  type InsertListing,
  type InsertPhoto,
  type Listing,
  type ListingOrigin,
  type ListingStatus,
} from "@/db/schema/listings";

/** Stable id and slug for the fallback category, so the upsert is idempotent. */
const DEFAULT_CATEGORY_ID = "transport-general";
const DEFAULT_CATEGORY_SLUG = "transport-general";
import { shipments, type InsertShipment } from "@/db/schema/shipments";
import { offers } from "@/db/schema/offers";
import {
  and,
  asc,
  desc,
  eq,
  exists,
  gt,
  gte,
  inArray,
  lte,
  lt,
  ne,
  notExists,
  notInArray,
  or,
  sql,
  count,
  type AnyColumn,
  type SQL,
} from "drizzle-orm";
import {
  corridorPath,
  KM_PER_DEGREE,
  type CorridorPath,
  type CorridorSegment,
  type LatLng,
} from "@/lib/route-corridor";
import {
  availabilityIntervals,
  type TimeSlot,
} from "@/lib/availability-window";
import { parseListingReference } from "@/lib/listing-reference";
import { FOLD_FROM, FOLD_TO, titlePatterns } from "@/lib/title-search";
import { COORDINATE_SCALE } from "@/lib/listing-coordinates";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A request nobody but its author has seen: still editable, still deletable. */
const UNPUBLISHED: ListingStatus[] = ["draft", "scheduled"];

export interface BrowseFilters {
  categoryId?: string;
  q?: string;
  origin?: "direct" | "expedion";
  /** Where the driver starts. */
  fromLat?: number;
  fromLng?: number;
  /** Where they are going. Present only for a "sur mon trajet" search. */
  toLat?: number;
  toLng?: number;
  /** Étapes between the two, in order. */
  via?: LatLng[];
  /** Radius around the departure, or half-width of the corridor. */
  radiusKm?: number;
  /**
   * « Sur mes trajets »: the viewer's declared trips, each with its own
   * half-width. A job passes when it lies along **any** of them. An empty
   * array matches nothing — someone with no trips has no jobs on them.
   */
  routes?: { path: CorridorPath; radiusKm: number }[];
  /** Leaves out this person's own requests: nobody carries their own job. */
  excludeShipperId?: string;
  /** « Urgentes » (V22): collected within `URGENT_WITHIN_HOURS`, as `isUrgent` reads it. */
  urgent?: boolean;
  minBudget?: number;
  maxBudget?: number;
  pickupFrom?: Date;
  pickupUntil?: Date;
  /** Days the driver is free, `YYYY-MM-DD`, with the times of day within them. */
  days?: string[];
  slots?: TimeSlot[];
  /** The client's `getTimezoneOffset()`. */
  tzOffset?: number;
  maxWeightKg?: number;
  sort?: string;
  page: number;
  limit: number;
}

/**
 * Not filters: who is asking, decided by the service and never by a query
 * string, which is why it is not a field of `BrowseFilters`.
 */
export interface BrowseOptions {
  /**
   * The location filters and the distance sort read the exact pins. Only for
   * a viewer shown every job's exact pin (staff, approved carriers); anyone
   * else is searched on the pins as their cards round them, so absent means
   * rounded (listing_privacy_spec.md §3).
   */
  exactLocation?: boolean;
}

/** A coordinate as a location filter reads it: the column, or the column rounded. */
type CoordinateSql = AnyColumn | SQL;

/**
 * Great-circle distance in km between a listing's pickup point and a target,
 * as a SQL expression. Good enough for marketplace radius filtering; PostGIS
 * would be the move if this ever needs to be exact.
 */
const distanceKmSql = (
  lat: number,
  lng: number,
  pickupLat: CoordinateSql,
  pickupLng: CoordinateSql
): SQL<number> =>
  sql<number>`(
    6371 * acos(
      least(1, greatest(-1,
        cos(radians(${lat})) * cos(radians(${pickupLat}))
        * cos(radians(${pickupLng}) - radians(${lng}))
        + sin(radians(${lat})) * sin(radians(${pickupLat}))
      ))
    )
  )`;

/**
 * « Titre de l'annonce »: the board's text search, on the title and nothing
 * else (board_route_search_spec.md §12).
 *
 * The title is the one text every audience may read
 * (listing_privacy_spec.md), so matching it tells a viewer nothing their card
 * does not. It used to be a French full-text match over title *and*
 * description, which answered on words the card never showed.
 *
 * Case and accents are folded on both sides — the typed text in TypeScript,
 * the column with `translate()` over the same table (`title-search.ts`).
 * Every word typed must appear; each is a bound `LIKE` pattern with `%`, `_`
 * and `\` escaped, so « 100% » is three characters and not a wildcard.
 *
 * A reference — « 100042 », « Réf. 100042 » — also finds its job, and still
 * only if the rest of the board's rules let it through
 * (listing_reference_spec.md §4).
 */
const titleSearchSql = (query: string): SQL | undefined => {
  const folded = sql`translate(lower(normalize(${listings.title}, NFC)), ${FOLD_FROM}, ${FOLD_TO})`;
  const words = titlePatterns(query).map(
    (pattern) => sql`${folded} like ${pattern} escape '\\'`
  );
  const reference = parseListingReference(query);
  const byTitle = words.length > 0 ? and(...words) : undefined;

  return reference === null
    ? byTitle
    : or(eq(listings.reference, reference), byTitle);
};

/**
 * Photos, lowest `order` first — used by every read that returns them.
 *
 * `order` is the index the photo was uploaded at (`listingsService.createListing`
 * numbers them from the array), so row zero is the photo the requester led
 * with, and that is the one the job board puts on the card. Without an explicit
 * order Postgres may return the rows however it likes, so "the first photo"
 * would be a different photo between two loads of the same board.
 */
const photosInOrder = { orderBy: [asc(photos.order)] };

/**
 * A projected constant, pinned to a floating-point type.
 *
 * Every one of these reaches Postgres as a bind parameter whose type is
 * inferred from its surroundings. A zero-length leg contributes a literal `0`
 * to that context, which was enough to infer *integer* for the whole
 * expression — so `ax = 375.894` arrived as "invalid input syntax for type
 * integer" and the board 500'd for anyone who typed one city into both fields.
 * Stating the type removes the inference.
 */
const real = (value: number): SQL<number> =>
  sql<number>`${value}::double precision`;

/**
 * A coordinate column as the public view shows it — `roundCoordinate` in
 * `src/lib/listing-coordinates.ts`, transcribed: the same double arithmetic,
 * so the filter and the card round every pin to the same point.
 */
const roundedSql = (column: AnyColumn): SQL<number> =>
  sql<number>`(floor(${column} * ${real(COORDINATE_SCALE)} + ${real(0.5)}) / ${real(COORDINATE_SCALE)})`;

/**
 * The four coordinates the location filters read, at the precision the
 * viewer may know them. A filter on the exact pin answers more precisely
 * than a card that rounds it, one radius at a time.
 */
const endpointsAt = (exact: boolean) => {
  const at = (column: AnyColumn): CoordinateSql =>
    exact ? column : roundedSql(column);
  return {
    pickupLat: at(listings.pickupLat),
    pickupLng: at(listings.pickupLng),
    dropoffLat: at(listings.dropoffLat),
    dropoffLng: at(listings.dropoffLng),
  };
};

/**
 * One leg's point-to-segment terms, as SQL.
 *
 * A transcription of `positionOnSegment` in `src/lib/route-corridor.ts`, built
 * from the path that module computes — the projection, the mean-latitude
 * scaling and the clamp are its work, and only this arithmetic is written
 * twice. Change one and change the other (board_route_search_spec.md §4.2).
 */
const segmentTerms = (
  segment: CorridorSegment,
  lngScale: number,
  latColumn: CoordinateSql,
  lngColumn: CoordinateSql
) => {
  const dx = segment.bx - segment.ax;
  const dy = segment.by - segment.ay;

  const px = sql`(${lngColumn} * ${real(lngScale)})`;
  const py = sql`(${latColumn} * ${real(KM_PER_DEGREE)})`;

  // A zero-length leg pins every point to its start, which turns the detour
  // below into plain distance from it — the limit as the end approaches the
  // start, so the degenerate case needs no branch.
  const t =
    segment.lengthSq === 0
      ? real(0)
      : sql`least(1, greatest(0, (
          (${px} - ${real(segment.ax)}) * ${real(dx)}
          + (${py} - ${real(segment.ay)}) * ${real(dy)}
        ) / ${real(segment.lengthSq)}))`;

  return {
    detourKm: sql<number>`sqrt(
      power(${px} - (${real(segment.ax)} + ${t} * ${real(dx)}), 2)
      + power(${py} - (${real(segment.ay)} + ${t} * ${real(dy)}), 2)
    )`,
    progressKm: sql<number>`(${real(segment.startKm)} + ${t} * ${real(segment.lengthKm)})`,
  };
};

/** How far a listing endpoint sits off the nearest leg, in km. */
const pathDetourKmSql = (
  path: CorridorPath,
  latColumn: CoordinateSql,
  lngColumn: CoordinateSql
): SQL<number> => {
  const detours = path.segments.map(
    (segment) => segmentTerms(segment, path.lngScale, latColumn, lngColumn).detourKm
  );

  return detours.length === 1
    ? detours[0]
    : sql<number>`least(${sql.join(detours, sql`, `)})`;
};

/**
 * How far along the whole path the nearest leg places an endpoint, in km.
 *
 * The nearest leg decides, so this is an argmin rather than a `least`. A
 * correlated subquery over the legs says that in one pass; spelling it as a
 * nested `CASE` would repeat the detour expression once per leg per leg.
 */
const pathProgressKmSql = (
  path: CorridorPath,
  latColumn: CoordinateSql,
  lngColumn: CoordinateSql
): SQL<number> => {
  const rows = path.segments.map((segment) => {
    const { detourKm, progressKm } = segmentTerms(
      segment,
      path.lngScale,
      latColumn,
      lngColumn
    );
    return sql`select ${detourKm} as d, ${progressKm} as g`;
  });

  if (rows.length === 1) {
    return segmentTerms(path.segments[0], path.lngScale, latColumn, lngColumn)
      .progressKm;
  }

  return sql<number>`(
    select leg.g from (${sql.join(rows, sql` union all `)}) as leg
    order by leg.d limit 1
  )`;
};

/** The pending offers of the listing in the outer query, as a subquery. */
function pendingOffersOf() {
  return db
    .select({ one: sql`1` })
    .from(offers)
    .where(and(eq(offers.listingId, listings.id), eq(offers.status, "pending")));
}

export const listingsDal = {
  async create(data: InsertListing, tx: Executor = db) {
    const [result] = await tx.insert(listings).values(data).returning();
    return result;
  },

  /**
   * The category a transport request falls into when nobody picked one.
   *
   * Upserted rather than looked up because `listings.category_id` is a foreign
   * key and an environment whose seed predates this row would otherwise fail
   * the insert — which reads as "posting a job is broken" rather than "this
   * database has no categories yet". Escalation learned the same lesson; see
   * `resolveCategoryId` in `expedion-escalation.service.ts`.
   */
  async ensureDefaultCategory(tx: Executor = db) {
    await tx
      .insert(categories)
      .values({
        id: DEFAULT_CATEGORY_ID,
        name: "Transport (général)",
        slug: DEFAULT_CATEGORY_SLUG,
        description:
          "Demandes de transport déposées directement sur Expeditop.",
      })
      .onConflictDoNothing();

    const row = await tx.query.categories.findFirst({
      where: eq(categories.slug, DEFAULT_CATEGORY_SLUG),
    });
    return row?.id ?? DEFAULT_CATEGORY_ID;
  },

  async getById(id: string, tx: Executor = db) {
    return await tx.query.listings.findFirst({
      where: eq(listings.id, id),
      with: { photos: photosInOrder, shipper: true, category: true },
    });
  },

  /**
   * The listing minted from a given Expedion quote, if escalation got that far.
   * `externalRef` holds the quote id, so this is the idempotency key that lets
   * a retried escalation adopt an orphaned listing rather than mint a second.
   */
  async getByExternalRef(externalRef: string, tx: Executor = db) {
    return await tx.query.listings.findFirst({
      where: and(
        eq(listings.origin, "expedion"),
        eq(listings.externalRef, externalRef)
      ),
      with: { photos: photosInOrder, shipper: true, category: true },
    });
  },

  /** Locks the listing for the accept transaction. */
  async getByIdForUpdate(id: string, tx: Executor) {
    const [result] = await tx
      .select()
      .from(listings)
      .where(eq(listings.id, id))
      .for("update");
    return result;
  },

  /**
   * Fills the map pins a request was posted without
   * (`listing-pins.service.ts`). `coalesce` keeps any pin already there — one
   * the requester dropped meanwhile always wins over a geocoded guess.
   */
  async setMissingPins(
    id: string,
    pins: {
      pickupLat: number;
      pickupLng: number;
      dropoffLat: number;
      dropoffLng: number;
    },
    tx: Executor = db
  ) {
    const [row] = await tx
      .update(listings)
      .set({
        pickupLat: sql`coalesce(${listings.pickupLat}, ${pins.pickupLat})`,
        pickupLng: sql`coalesce(${listings.pickupLng}, ${pins.pickupLng})`,
        dropoffLat: sql`coalesce(${listings.dropoffLat}, ${pins.dropoffLat})`,
        dropoffLng: sql`coalesce(${listings.dropoffLng}, ${pins.dropoffLng})`,
        updatedAt: new Date(),
      })
      .where(eq(listings.id, id))
      .returning({
        pickupLat: listings.pickupLat,
        pickupLng: listings.pickupLng,
        dropoffLat: listings.dropoffLat,
        dropoffLng: listings.dropoffLng,
      });
    return row;
  },

  /**
   * How many requests a person has put on the board, and how many of those a
   * transporter took (client_feedback_2026_10_21_spec.md §D6). « Posted » is
   * every request that went live — drafts and scheduled ones have not; « taken »
   * is every one with an award standing, carried or delivered. A job
   * re-boarded after a withdrawal is open again and counts as posted only.
   */
  async activityCounts(shipperId: string, tx: Executor = db) {
    const [row] = await tx
      .select({
        posted: sql<number>`count(*) filter (where ${listings.status} not in ('draft', 'scheduled'))::int`,
        taken: sql<number>`count(*) filter (where ${listings.status} in ('awarded', 'in_progress', 'completed'))::int`,
      })
      .from(listings)
      .where(eq(listings.shipperId, shipperId));
    return { posted: Number(row?.posted ?? 0), taken: Number(row?.taken ?? 0) };
  },

  async getByShipperId(
    shipperId: string,
    status?: ListingStatus,
    tx: Executor = db
  ) {
    const conditions = [eq(listings.shipperId, shipperId)];
    if (status) conditions.push(eq(listings.status, status));

    return await tx.query.listings.findMany({
      where: and(...conditions),
      with: { photos: photosInOrder, category: true },
      orderBy: [desc(listings.createdAt)],
    });
  },

  async update(id: string, data: Partial<InsertListing>, tx: Executor = db) {
    const [result] = await tx
      .update(listings)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(listings.id, id))
      .returning();
    return result;
  },

  async delete(id: string, tx: Executor = db) {
    await tx.delete(listings).where(eq(listings.id, id));
  },

  /** Marketplace browse. Only open jobs are ever returned here. */
  async browse(
    filters: BrowseFilters,
    options: BrowseOptions = {},
    tx: Executor = db
  ) {
    const conditions: (SQL | undefined)[] = [
      eq(listings.status, "open"),
      gte(listings.expiresAt, new Date()),
    ];

    if (filters.categoryId) {
      conditions.push(eq(listings.categoryId, filters.categoryId));
    }
    if (filters.q) {
      conditions.push(titleSearchSql(filters.q));
    }
    if (filters.origin) {
      conditions.push(eq(listings.origin, filters.origin));
    }
    if (filters.minBudget !== undefined) {
      conditions.push(gte(listings.budgetCents, filters.minBudget));
    }
    if (filters.maxBudget !== undefined) {
      conditions.push(lte(listings.budgetCents, filters.maxBudget));
    }
    if (filters.pickupFrom) {
      conditions.push(gte(listings.pickupUntil, filters.pickupFrom));
    }
    if (filters.pickupUntil) {
      conditions.push(lte(listings.pickupFrom, filters.pickupUntil));
    }
    if (filters.maxWeightKg !== undefined) {
      conditions.push(lte(listings.weightKg, filters.maxWeightKg));
    }

    // The days a driver can drive, as instants. A job matches when its pickup
    // window overlaps any one of them — overlap rather than containment,
    // because narrowing a fortnight-wide window is the point.
    const intervals = availabilityIntervals(
      filters.days ?? [],
      filters.slots ?? [],
      filters.tzOffset ?? 0
    );

    if (intervals.length > 0) {
      conditions.push(
        or(
          ...intervals.map((interval) =>
            and(
              lte(listings.pickupFrom, interval.end),
              gte(listings.pickupUntil, interval.start)
            )
          )
        )
      );
    }

    // The search mode is derived, never declared: an arrival makes this a
    // corridor, its absence a radius (board_route_search_spec.md §2). Étapes
    // ride on the arrival — waypoints with nowhere to go describe no path.
    const hasOrigin =
      filters.fromLat !== undefined &&
      filters.fromLng !== undefined &&
      filters.radiusKm !== undefined;

    const path =
      hasOrigin && filters.toLat !== undefined && filters.toLng !== undefined
        ? corridorPath([
            { lat: filters.fromLat!, lng: filters.fromLng! },
            ...((filters.via ?? []) as LatLng[]),
            { lat: filters.toLat!, lng: filters.toLng! },
          ])
        : null;

    // Every location question below — radius, corridor, direction, and the
    // distance sort — reads the pins at the precision this viewer may know
    // them, never more precisely than their cards show.
    const at = endpointsAt(options.exactLocation === true);

    /** Distance from the driver, however they described where they are going. */
    const proximityKm = path
      ? pathDetourKmSql(path, at.pickupLat, at.pickupLng)
      : hasOrigin
        ? distanceKmSql(filters.fromLat!, filters.fromLng!, at.pickupLat, at.pickupLng)
        : null;

    if (path) {
      // Both ends inside the corridor, and the load travelling the driver's
      // way: Bordeaux → Paris is offered Angoulême → Orléans, never the
      // reverse.
      conditions.push(
        lte(proximityKm!, filters.radiusKm!),
        lte(
          pathDetourKmSql(path, at.dropoffLat, at.dropoffLng),
          filters.radiusKm!
        ),
        lte(
          pathProgressKmSql(path, at.pickupLat, at.pickupLng),
          pathProgressKmSql(path, at.dropoffLat, at.dropoffLng)
        )
      );
    } else if (proximityKm) {
      conditions.push(lte(proximityKm, filters.radiusKm!));
    }

    // The same three questions as the corridor above, asked once per declared
    // trip and joined by OR. `false` for no trips: `or()` of nothing is
    // undefined, which `and()` would drop — and show the whole board.
    if (filters.routes) {
      conditions.push(
        filters.routes.length === 0
          ? sql`false`
          : or(
              ...filters.routes.map((route) =>
                and(
                  lte(pathDetourKmSql(route.path, at.pickupLat, at.pickupLng), route.radiusKm),
                  lte(pathDetourKmSql(route.path, at.dropoffLat, at.dropoffLng), route.radiusKm),
                  lte(
                    pathProgressKmSql(route.path, at.pickupLat, at.pickupLng),
                    pathProgressKmSql(route.path, at.dropoffLat, at.dropoffLng)
                  )
                )
              )
            )
      );
    }
    if (filters.excludeShipperId) {
      conditions.push(ne(listings.shipperId, filters.excludeShipperId));
    }
    if (filters.urgent) {
      // « Collected by »: the end of a flexible window, the start of a fixed
      // one. ISO strings with a cast, never a Date in `sql` (gotcha 23).
      const now = new Date();
      const limit = new Date(now.getTime() + URGENT_WITHIN_HOURS * 3_600_000);
      const collectBy = sql`case when ${listings.isFlexible} then ${listings.pickupUntil} else ${listings.pickupFrom} end`;
      conditions.push(sql`${collectBy} > ${now.toISOString()}::timestamptz`);
      conditions.push(sql`${collectBy} <= ${limit.toISOString()}::timestamptz`);
    }

    const where = and(...conditions);
    // « Plus récentes » means most recently *published*: a draft finished
    // today or a request the scheduler published today is news today, whatever
    // day it was first saved (draft_requests_spec.md §5).
    const newest = desc(sql`coalesce(${listings.publishedAt}, ${listings.createdAt})`);
    // The unique reference settles ties, which LIMIT/OFFSET pages need: rows
    // that sort equal have no stable order between two queries, so a job
    // could show on two pages and another on none. Ties are common — one
    // scheduler run publishes its whole batch at one instant, and budgets
    // repeat.
    const tiebreak = desc(listings.reference);
    const orderBy = {
      created_desc: [newest, tiebreak],
      budget_desc: [desc(listings.budgetCents), tiebreak],
      budget_asc: [asc(listings.budgetCents), tiebreak],
      pickup_asc: [asc(listings.pickupFrom), tiebreak],
      distance_asc: proximityKm ? [asc(proximityKm), tiebreak] : [newest, tiebreak],
    }[filters.sort ?? "created_desc"] ?? [newest, tiebreak];

    const items = await tx.query.listings.findMany({
      where,
      with: { photos: photosInOrder, category: true, shipper: true },
      orderBy,
      limit: filters.limit,
      offset: (filters.page - 1) * filters.limit,
    });

    const [totals] = await tx
      .select({ total: count(listings.id) })
      .from(listings)
      .where(where);

    return { items, total: Number(totals?.total ?? 0) };
  },

  /**
   * Every job, any status, for staff moderation. Unlike `browse` above, a
   * `draft`, `awarded`, `in_progress`, `completed`, `cancelled` or `expired`
   * listing is exactly what this is for — the board's "only open" rule does
   * not apply here.
   */
  async adminList(
    filters: {
      status?: ListingStatus;
      origin?: ListingOrigin;
      /** Leave out drafts and scheduled requests: not on the board yet. */
      posted?: boolean;
      page: number;
      limit: number;
    },
    tx: Executor = db
  ) {
    // `and()` drops undefined operands, and answers undefined when none are
    // left, so an unfiltered call still matches every row.
    const where = and(
      filters.status ? eq(listings.status, filters.status) : undefined,
      filters.origin ? eq(listings.origin, filters.origin) : undefined,
      filters.posted
        ? notInArray(listings.status, ["draft", "scheduled"])
        : undefined
    );

    const items = await tx.query.listings.findMany({
      where,
      with: { photos: photosInOrder, category: true, shipper: true },
      orderBy: [desc(listings.createdAt)],
      limit: filters.limit,
      offset: (filters.page - 1) * filters.limit,
    });

    const [totals] = await tx
      .select({ total: count(listings.id) })
      .from(listings)
      .where(where);

    return { items, total: Number(totals?.total ?? 0) };
  },

  /**
   * Open jobs the expiry cron should close: past their bidding deadline, and
   * either with no offer left to choose from or with a pickup window that has
   * itself ended. A job somebody has bid on is not taken away from the person
   * choosing while the pickup can still happen (expiry_rule_spec.md §2).
   */
  async findExpired(now: Date, tx: Executor = db) {
    return await tx.query.listings.findMany({
      where: and(
        eq(listings.status, "open"),
        lt(listings.expiresAt, now),
        or(lte(listings.pickupUntil, now), notExists(pendingOffersOf()))
      ),
    });
  },

  /**
   * Open jobs whose bidding has closed with offers still pending and a pickup
   * window still ahead: closed to new offers, open to a choice.
   */
  async findAwaitingChoice(now: Date, tx: Executor = db) {
    return await tx.query.listings.findMany({
      where: and(
        eq(listings.status, "open"),
        lt(listings.expiresAt, now),
        gt(listings.pickupUntil, now),
        exists(pendingOffersOf())
      ),
    });
  },

  /**
   * `open` → `expired` in one conditional statement. Returns the row only when
   * this call made the move, so an award that landed between the sweep's read
   * and its write is never overwritten (and the caller skips its side effects).
   */
  async markExpired(id: string, tx: Executor = db): Promise<Listing | undefined> {
    const [result] = await tx
      .update(listings)
      .set({ status: "expired", updatedAt: new Date() })
      .where(and(eq(listings.id, id), eq(listings.status, "open")))
      .returning();
    return result;
  },

  /**
   * Overwrites a request that has not gone live — a draft or a scheduled one —
   * in one conditional statement, so two tabs, a double click or a delete in
   * between cannot both win: whoever finds the row in that state writes it,
   * and the other gets `undefined` (draft_requests_spec.md §3).
   */
  async updateUnpublished(
    id: string,
    shipperId: string,
    data: Partial<InsertListing>,
    tx: Executor = db
  ): Promise<Listing | undefined> {
    const [result] = await tx
      .update(listings)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(listings.id, id),
          eq(listings.shipperId, shipperId),
          inArray(listings.status, UNPUBLISHED)
        )
      )
      .returning();
    return result;
  },

  /** The same guard for a delete; the photos go with it (cascade). */
  async deleteUnpublished(
    id: string,
    shipperId: string,
    tx: Executor = db
  ): Promise<{ id: string } | undefined> {
    const [result] = await tx
      .delete(listings)
      .where(
        and(
          eq(listings.id, id),
          eq(listings.shipperId, shipperId),
          inArray(listings.status, UNPUBLISHED)
        )
      )
      .returning({ id: listings.id });
    return result;
  },

  /** Moves a listing only if it is still in `status` — the scheduler's guard. */
  async updateIfStatus(
    id: string,
    status: ListingStatus,
    data: Partial<InsertListing>,
    tx: Executor = db
  ): Promise<Listing | undefined> {
    const [result] = await tx
      .update(listings)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(listings.id, id), eq(listings.status, status)))
      .returning();
    return result;
  },

  /**
   * A new draft from a request that has ended, for « Republier »
   * (no_dead_ends_spec.md §3). The row is copied as stored, so a column added
   * later comes along without anyone remembering it here; only what the
   * server owns is reset — identity, status, the award, the Expedion link, the
   * counters and every lifecycle stamp. The reference is the sequence's next
   * number. The photos come too: the image sweep keeps an object while any
   * row names it.
   */
  async copyAsDraft(
    sourceId: string,
    draft: { id: string; expiresAt: Date },
    tx: Executor = db
  ): Promise<Listing | undefined> {
    const [source] = await tx.select().from(listings).where(eq(listings.id, sourceId));
    if (!source) return undefined;

    const { id: _id, reference: _reference, createdAt: _c, updatedAt: _u, ...columns } = source;
    const [copy] = await tx
      .insert(listings)
      .values({
        ...columns,
        id: draft.id,
        status: "draft",
        acceptedOfferId: null,
        origin: "direct",
        externalRef: null,
        offersCount: 0,
        views: 0,
        expiresAt: draft.expiresAt,
        reopenedAt: null,
        scheduledPublishAt: null,
        publishedAt: null,
      })
      .returning();

    const sourcePhotos = await tx
      .select({ url: photos.url, order: photos.order })
      .from(photos)
      .where(eq(photos.listingId, sourceId));
    if (sourcePhotos.length > 0) {
      await tx
        .insert(photos)
        .values(sourcePhotos.map((p) => ({ id: nanoid(), listingId: copy.id, ...p })));
    }
    return copy;
  },

  /** Scheduled jobs whose go-live instant has arrived, for the publish cron. */
  async findDueScheduled(now: Date, tx: Executor = db) {
    return await tx.query.listings.findMany({
      where: and(
        eq(listings.status, "scheduled"),
        lte(listings.scheduledPublishAt, now)
      ),
    });
  },

  /**
   * The scheduler's claim on one request: the row, locked for the caller's
   * transaction, only while it is still scheduled and due. A request saved
   * meanwhile is read as saved — re-scheduled for later, it no longer
   * matches — and one being saved right now is skipped until the next run.
   */
  async lockDueScheduled(id: string, now: Date, tx: Executor): Promise<Listing | undefined> {
    const [row] = await tx
      .select()
      .from(listings)
      .where(
        and(
          eq(listings.id, id),
          eq(listings.status, "scheduled"),
          lte(listings.scheduledPublishAt, now)
        )
      )
      .for("update", { skipLocked: true });
    return row;
  },

  async incrementViews(id: string, tx: Executor = db) {
    await tx
      .update(listings)
      .set({ views: sql`${listings.views} + 1` })
      .where(eq(listings.id, id));
  },

  // ---- Photos ----

  async addPhotos(rows: InsertPhoto[], tx: Executor = db) {
    if (rows.length === 0) return [];
    return await tx.insert(photos).values(rows).returning();
  },

  async deletePhotos(listingId: string, tx: Executor = db) {
    await tx.delete(photos).where(eq(photos.listingId, listingId));
  },

  /** A request's photos, replaced as a set — what the form holds is the truth. */
  async replacePhotos(listingId: string, rows: InsertPhoto[], tx: Executor = db) {
    await tx.delete(photos).where(eq(photos.listingId, listingId));
    if (rows.length > 0) await tx.insert(photos).values(rows);
  },

  // ---- Shipment handoff ----
  // The award transaction creates the shipment alongside the listing update,
  // so those writes live here rather than crossing into the shipments DAL.

  async createShipment(data: InsertShipment, tx: Executor = db) {
    const [result] = await tx.insert(shipments).values(data).returning();
    return result;
  },

  async getShipmentByOfferId(offerId: string, tx: Executor = db) {
    return await tx.query.shipments.findFirst({
      where: eq(shipments.offerId, offerId),
    });
  },
};
