import { render, renderHook, screen, act } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { RequestViewSwitcher, useRequestView } from "../RequestViews";

/**
 * The board (ticket #FRXVXN6L) reuses « Mes demandes »' switch with two views
 * and a storage key of its own, so one screen's choice never changes the other.
 */
describe("RequestViews on the job board", () => {
  beforeEach(() => window.localStorage.clear());

  it("shows only the views it is given", () => {
    render(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <RequestViewSwitcher view="cards" onChange={() => {}} options={["cards", "list"]} />
      </NextIntlClientProvider>
    );

    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Cartes" })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens on cards and remembers a choice under its own key", () => {
    const opts = { storageKey: "board.view", allowed: ["cards", "list"] as const };
    const { result } = renderHook(() => useRequestView("cards", opts));
    expect(result.current.view).toBe("cards");

    act(() => result.current.setView("list"));
    expect(window.localStorage.getItem("board.view")).toBe("list");
    expect(window.localStorage.getItem("expeditoo.myRequests.view")).toBeNull();
  });

  it("ignores a stored view the screen does not offer", () => {
    window.localStorage.setItem("board.view", "map");
    const opts = { storageKey: "board.view", allowed: ["cards", "list"] as const };
    const { result } = renderHook(() => useRequestView("cards", opts));
    expect(result.current.view).toBe("cards");
  });
});
