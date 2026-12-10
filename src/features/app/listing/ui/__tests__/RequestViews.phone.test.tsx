import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useRequestView } from "../RequestViews";

/**
 * « Mes demandes » on a phone (L1): the detailed row is two or three to a
 * screen, so a phone opens on cards until the viewer chooses otherwise.
 */
describe("useRequestView on a phone", () => {
  const media = (matches: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query }));

  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("opens on the phone view when nothing was chosen", () => {
    media(true);
    const { result } = renderHook(() => useRequestView("detailed", { phoneFallback: "cards" }));
    expect(result.current.view).toBe("cards");
  });

  it("keeps the desktop default from sm up", () => {
    media(false);
    const { result } = renderHook(() => useRequestView("detailed", { phoneFallback: "cards" }));
    expect(result.current.view).toBe("detailed");
  });

  it("lets a stored choice win over the phone default", () => {
    media(true);
    window.localStorage.setItem("expeditoo.myRequests.view", "detailed");
    const { result } = renderHook(() => useRequestView("detailed", { phoneFallback: "cards" }));
    expect(result.current.view).toBe("detailed");
  });
});
