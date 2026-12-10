/**
 * Several precise pickup dates on one request (R14, timing_per_end_spec.md §3).
 *
 * A request on « date précise » may name up to `MAX_PICKUP_DATES` days. Each
 * is its own window; `pickup_from` / `pickup_until` stay the **envelope** —
 * the first window's start and the last one's end — so sorting, expiry and
 * everything that reads the pair keeps working. `pickup_windows` is `null`
 * for the ordinary request with one window.
 *
 * Stored as ISO instants, not day strings: an offer's slot is compared as an
 * interval, so nobody has to agree on whose midnight a « day » means.
 */
export const MAX_PICKUP_DATES = 6;

export interface PickupSpan {
  from: string;
  until: string;
}

interface WithWindows {
  pickupFrom: Date | string;
  pickupUntil: Date | string;
  pickupWindows?: readonly PickupSpan[] | null;
}

export interface Interval {
  from: Date;
  until: Date;
}

/** The windows an offer may fall in: the named dates, or the one envelope. */
export function pickupIntervals(listing: WithWindows): Interval[] {
  const spans = listing.pickupWindows;
  if (spans && spans.length > 1) {
    return spans.map((span) => ({ from: new Date(span.from), until: new Date(span.until) }));
  }
  return [{ from: new Date(listing.pickupFrom), until: new Date(listing.pickupUntil) }];
}

/** True when the request names more than one precise pickup date. */
export const hasSeveralPickupDates = (listing: Pick<WithWindows, "pickupWindows">) =>
  (listing.pickupWindows?.length ?? 0) > 1;

/**
 * What is wrong with a set of windows against its envelope, or `null`.
 * One window is not a set: it is the envelope, and is sent as none.
 */
export function pickupWindowsProblem(
  windows: readonly Interval[],
  envelope: Interval
): "TOO_FEW" | "TOO_MANY" | "INVERTED" | "UNORDERED" | "OUTSIDE_ENVELOPE" | null {
  if (windows.length < 2) return "TOO_FEW";
  if (windows.length > MAX_PICKUP_DATES) return "TOO_MANY";
  for (let i = 0; i < windows.length; i++) {
    if (windows[i].from >= windows[i].until) return "INVERTED";
    if (i > 0 && windows[i].from < windows[i - 1].until) return "UNORDERED";
  }
  const first = windows[0];
  const last = windows[windows.length - 1];
  // The envelope is exactly the set's own ends: a wider pair would let
  // `pickup_asc`, urgency and the bidding deadline read dates nobody named.
  if (
    first.from.getTime() !== envelope.from.getTime() ||
    last.until.getTime() !== envelope.until.getTime()
  ) {
    return "OUTSIDE_ENVELOPE";
  }
  return null;
}
