import { describe, expect, it } from "vitest";
import {
  GUEST_REQUEST_KEY,
  GUEST_REQUEST_TTL_MS,
  GUEST_SIGNUP_PATH,
  keepGuestRequest,
  takeGuestRequest,
} from "../guest-request";
import { defaultTimingState } from "../timing";

// docs/specs/guest_request_spec.md §3 — what is kept on the device, and how
// it comes back.

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const NOW = Date.UTC(2026, 11, 10, 9);
const timing = defaultTimingState();

describe("keeping a guest's request", () => {
  it("comes back once, as the form's starting point, and is gone after", () => {
    const storage = memory();
    expect(keepGuestRequest(storage, { values: { title: "Piano droit" }, timing }, NOW)).toBe(true);

    const back = takeGuestRequest(storage, NOW + 60_000);
    expect(back?.values.title).toBe("Piano droit");
    expect(back?.timing).toEqual(timing);
    expect(back?.snappedTimes).toEqual([]);
    expect(storage.items.has(GUEST_REQUEST_KEY)).toBe(false);
    expect(takeGuestRequest(storage, NOW + 120_000)).toBeNull();
  });

  it("never keeps or restores a photo: none can exist before an account", () => {
    const storage = memory();
    keepGuestRequest(storage, { values: { title: "Vélo", photos: ["https://x/y.jpg"] }, timing }, NOW);

    expect(JSON.parse(storage.items.get(GUEST_REQUEST_KEY) ?? "{}").values.photos).toEqual([]);
    expect(takeGuestRequest(storage, NOW)).toMatchObject({ photos: [], values: { photos: [] } });
  });

  it("drops a copy older than a week, and removes it", () => {
    const storage = memory();
    keepGuestRequest(storage, { values: { title: "Vélo" }, timing }, NOW);

    expect(takeGuestRequest(storage, NOW + GUEST_REQUEST_TTL_MS + 1)).toBeNull();
    expect(storage.items.size).toBe(0);
  });

  it.each([
    ["not JSON", "{oops"],
    ["not an object", "[1,2]"],
    ["no values", JSON.stringify({ at: NOW })],
    ["a date from the future", JSON.stringify({ at: NOW + 10_000, values: {} })],
  ])("drops a copy that is %s", (_name, raw) => {
    const storage = memory({ [GUEST_REQUEST_KEY]: raw });

    expect(takeGuestRequest(storage, NOW)).toBeNull();
    expect(storage.items.size).toBe(0);
  });

  it("falls back to the default When step when the kept one is unreadable", () => {
    const storage = memory({
      [GUEST_REQUEST_KEY]: JSON.stringify({ at: NOW, values: { title: "Vélo" }, timing: "soon" }),
    });

    expect(takeGuestRequest(storage, NOW)?.timing.mode).toBe(defaultTimingState().mode);
  });

  it("says so when the device refuses to keep it", () => {
    const blocked = {
      getItem: () => null,
      removeItem: () => undefined,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(keepGuestRequest(blocked, { values: {}, timing }, NOW)).toBe(false);
  });

  it("sends the guest to sign up, and back to the form", () => {
    expect(GUEST_SIGNUP_PATH).toBe("/signup?callbackUrl=%2Fcreate");
  });
});
