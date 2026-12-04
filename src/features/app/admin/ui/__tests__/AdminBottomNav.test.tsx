import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../../../messages/en.json";
import fr from "../../../../../../messages/fr.json";

import { AdminBottomNav } from "../AdminBottomNav";
import { ADMIN_NAV_GROUPS } from "../../nav";

let pathname = "/admin/expedion";

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
// The bar shows what the session's roles may open; these tests are an admin's.
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { roles: ["shipper", "admin"] }, isLoading: false }),
}));
vi.mock("../../hooks/useAdminNavCounts", () => ({
  useAdminNavCounts: () => ({}),
}));

/** Every entry the nav marks as the current page. */
function activeLabels() {
  return screen
    .getAllByRole("menuitem")
    .filter((el) => el.getAttribute("aria-current") === "page")
    .map((el) => el.textContent?.trim());
}

function renderWith(locale: "en" | "fr" = "en", messages = en) {
  const onError = vi.fn<(error: Error) => void>();
  render(
    <NextIntlClientProvider locale={locale} messages={messages} onError={onError}>
      <AdminBottomNav />
    </NextIntlClientProvider>
  );
  return onError;
}

// jsdom implements no scrolling, and the nav centres the active entry on
// mount. Nothing here asserts on the scroll — it just must not throw.
Element.prototype.scrollTo ??= () => {};

beforeEach(() => {
  pathname = "/admin/expedion";
});

describe("AdminBottomNav", () => {
  it.each([
    ["en", en],
    ["fr", fr],
  ] as const)("resolves every message key in %s", (locale, messages) => {
    const onError = renderWith(locale, messages);

    expect(onError.mock.calls.map(([e]) => e.message)).toEqual([]);
  });

  it("reaches Expedion clients, which the sidebar cannot on mobile", () => {
    // Below xl there is no sidebar, so an entry missing here is a page no
    // admin on a phone can open at all.
    renderWith();

    expect(
      screen.getByRole("menuitem", { name: /Expedion clients/ })
    ).toHaveAttribute("href", "/admin/expedion-clients");
  });

  it("reaches every page the sidebar does, so none is desktop-only", () => {
    // It lacked Awards, Withdrawals and Incidents: on a phone those pages could
    // not be opened at all. Both read the same list now.
    renderWith();

    const hrefs = screen.getAllByRole("menuitem").map((el) => el.getAttribute("href"));
    expect(hrefs).toEqual(ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href)));
  });

  it("marks exactly one entry current when one route prefixes another", () => {
    // `/admin/expedion-clients` starts with `/admin/expedion`, so a bare
    // startsWith lit both tabs and the auto-scroll centred on the wrong one.
    pathname = "/admin/expedion-clients";

    renderWith();

    expect(activeLabels()).toEqual(["Clients"]);
  });

  it("does not let the longer route claim the shorter one either", () => {
    pathname = "/admin/expedion";

    renderWith();

    expect(activeLabels()).toEqual(["Bridge"]);
  });

  it("keeps a child route under its parent entry", () => {
    pathname = "/admin/users/abc123";

    renderWith();

    expect(activeLabels()).toEqual(["Users"]);
  });

  // MOBILE-UI.md: labels 11px on one line, a bar of at most 60px. A two-word
  // label wrapped and made the capsule 66px; the four long ones carry a short
  // word on the bar and keep the full wording as the link's name.
  it.each([
    ["en", en, ["Bridge", "Clients", "Support"]],
    ["fr", fr, ["Passerelle", "Attribution", "Clients", "Support"]],
  ] as const)("shows one short word in %s and names the link in full", (locale, messages, words) => {
    renderWith(locale, messages);

    const items = screen.getAllByRole("menuitem");
    const visible = items.map((el) => el.textContent?.trim() ?? "");
    for (const word of words) expect(visible).toContain(word);
    // Nothing the bar shows is two words, except an entry that needs no
    // shortening ("Award queue", "Settings"…): none longer than 12 letters.
    for (const text of visible) expect(text.length).toBeLessThanOrEqual(12);

    const named = items.filter((el) => el.hasAttribute("aria-label"));
    expect(named.length).toBeGreaterThanOrEqual(words.length - 1);
    for (const el of named) {
      // Label in name: the visible word is part of the accessible name.
      expect(el.getAttribute("aria-label")!.toLowerCase()).toContain(
        el.textContent!.trim().toLowerCase()
      );
    }
  });

  it("keeps the full wording for the sidebar and the page headings", () => {
    expect(en.admin.navigation.expedion).toBe("Expedion bridge");
    expect(fr.admin.navigation.expedion).toBe("Passerelle Expedion");
    expect(fr.admin.navigation.supportChats).toBe("Chats de support");
  });

  it("is a 48px item in a 58px capsule, on one line", () => {
    const source = readFileSync(
      join(process.cwd(), "src/features/app/admin/ui/AdminBottomNav.tsx"),
      "utf8"
    );
    expect(source).toContain("min-h-12 w-[76px]");
    expect(source).not.toContain("min-h-14");
  });
});
