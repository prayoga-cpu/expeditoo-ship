import type { ResumedForm } from "./from-listing";
import type { JobFormValues } from "./schemas";
import { defaultTimingState, type TimingState } from "./timing";

/**
 * A request written before an account exists
 * (docs/specs/guest_request_spec.md). The form opens signed-out; « Publier »
 * keeps what was typed **on this device**, sends the visitor to create their
 * account, and the form picks it back up the next time it opens with a
 * session. Nothing reaches the server until then: `POST /api/listings` still
 * needs a session, and so does every photo upload — which is why a guest's
 * request carries no photo.
 */

export const GUEST_REQUEST_KEY = "expeditop.guest-request.v1";
/** Long enough to verify an e-mail address; short enough for a shared device. */
export const GUEST_REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

interface Kept {
  at: number;
  values: Partial<JobFormValues>;
  timing: TimingState;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isTiming = (value: unknown): value is TimingState =>
  isRecord(value) &&
  typeof value.mode === "string" &&
  isRecord(value.pickup) &&
  isRecord(value.dropoff);

/** Keep the form as it stands. A full or blocked storage says `false`. */
export function keepGuestRequest(
  storage: Storage,
  request: { values: Partial<JobFormValues>; timing: TimingState },
  now: number
): boolean {
  // No photo exists yet, and none may be claimed by a stored string.
  const kept: Kept = { at: now, values: { ...request.values, photos: [] }, timing: request.timing };
  try {
    storage.setItem(GUEST_REQUEST_KEY, JSON.stringify(kept));
    return true;
  } catch {
    return false;
  }
}

/**
 * The kept request, **removed as it is read**: it is restored once, and a
 * stale or unreadable copy is dropped rather than tried again. What comes
 * back is the form's starting point and nothing more — every value is still
 * read by the schema on « Suivant » and « Publier », as if typed.
 */
export function takeGuestRequest(storage: Storage, now: number): ResumedForm | null {
  let raw: string | null;
  try {
    raw = storage.getItem(GUEST_REQUEST_KEY);
    if (raw !== null) storage.removeItem(GUEST_REQUEST_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;

  let kept: unknown;
  try {
    kept = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(kept) || typeof kept.at !== "number" || !isRecord(kept.values)) return null;
  if (now - kept.at > GUEST_REQUEST_TTL_MS || kept.at > now) return null;

  return {
    values: { ...(kept.values as Partial<JobFormValues>), photos: [] },
    timing: isTiming(kept.timing) ? kept.timing : defaultTimingState(),
    photos: [],
    snappedTimes: [],
  };
}

/** For a visitor who already has an account: sign in, then the form. */
export const GUEST_SIGNIN_PATH = `/signin?callbackUrl=${encodeURIComponent("/create")}`;

/** Where a guest goes to create the account, and comes back from. */
export const GUEST_SIGNUP_PATH = `/signup?callbackUrl=${encodeURIComponent("/create")}`;
