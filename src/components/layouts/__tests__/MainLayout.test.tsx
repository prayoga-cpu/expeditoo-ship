import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../messages/en.json";

import { MainLayout } from "../MainLayout";
import { withSidebarCopy } from "./sidebar-messages";
import { SIDEBAR_RAIL_KEY } from "../use-sidebar-rail";
import { AccessModeProvider } from "@/lib/access-mode-context";
import { ACTIVE_ACCESS_KEY } from "@/lib/active-access";
import type { CarrierApplication } from "@/features/app/carrier/api/carrier.api";

/**
 * The desktop sidebar used to show one static list to every account
 * regardless of role — carrier-only links like "My Trips" sat in front of a
 * plain shipper, while BottomNav.tsx already filtered its mobile list by
 * role. This pins that the two now agree, sourced from the same shared
 * access-mode-context.tsx the switcher also reads.
 */

const auth: { user: { roles: string[] } | null; isLoading?: boolean } = { user: null };
const replace = vi.fn();
let application: CarrierApplication | null = null;
let applicationLoading = false;

vi.mock("@/features/app/profile/ui/RequiredContactDialog", () => ({
  RequiredContactDialog: () => null,
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/home",
  useRouter: () => ({ push: vi.fn(), replace }),
}));
vi.mock("@/features/app/messages/hooks", () => ({
  useUnreadMessages: () => ({ unreadCount: 0 }),
}));
vi.mock("../../NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("../HeaderToolbox", () => ({ HeaderToolbox: () => null }));
vi.mock("../HeaderQuickActions", () => ({ HeaderQuickActions: () => null }));
vi.mock("../../ui/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("../../ui/lang-toggle", () => ({ LangToggle: () => null }));
vi.mock("@/features/app/carrier/hooks/useCarrier", () => ({
  useCarrierApplication: () => ({ data: application, isLoading: applicationLoading }),
}));

function renderWith() {
  return render(
    <NextIntlClientProvider locale="en" messages={withSidebarCopy(en)}>
      <AccessModeProvider>
        <MainLayout>content</MainLayout>
      </AccessModeProvider>
    </NextIntlClientProvider>
  );
}

const sidebarHrefs = () =>
  screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
    .filter((href): href is string => href !== null);

describe("MainLayout sidebar rail", () => {
  beforeEach(() => {
    window.localStorage.clear();
    application = null;
    auth.user = { roles: ["carrier", "driver"] };
    window.matchMedia = (() => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });

  const sidebarLinks = () =>
    within(screen.getByRole("complementary")).getAllByRole("link").length;

  it("renders the three-line toggle, wired to the sidebar", () => {
    renderWith();
    const toggle = screen.getByRole("button", { name: "Expand the menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", screen.getByRole("complementary").id);
  });

  it("is a rail by default below xl, and expanding it loses no entry", () => {
    renderWith();
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveAttribute("data-rail", "auto");
    const before = sidebarLinks();

    fireEvent.click(screen.getByRole("button", { name: "Expand the menu" }));

    expect(aside).toHaveAttribute("data-rail", "off");
    expect(sidebarLinks()).toBe(before);
    expect(screen.getByRole("button", { name: "Collapse the menu" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(window.localStorage.getItem(SIDEBAR_RAIL_KEY)).toBe("expanded");
  });

  it("keeps every link named and titled for the rail", () => {
    renderWith();
    const aside = within(screen.getByRole("complementary"));
    const trips = aside.getByRole("link", { name: "My trips" });
    expect(trips).toHaveAttribute("title", "My trips");
  });

  it("restores a remembered rail", () => {
    window.localStorage.setItem(SIDEBAR_RAIL_KEY, "rail");
    renderWith();
    expect(screen.getByRole("complementary")).toHaveAttribute("data-rail", "on");
  });

  it("shows the sidebar from lg and drops the phone bar there", () => {
    renderWith();
    const aside = screen.getByRole("complementary");
    expect(aside.className).toContain("lg:flex");
    expect(aside.className).not.toContain("xl:flex");
    const bar = screen
      .getAllByRole("link", { name: /Messages/ })
      .map((link) => link.closest("nav"))
      .find((nav) => !nav?.closest("aside"));
    expect(bar?.className).toContain("lg:hidden");
    expect(bar?.className).not.toContain("xl:hidden");
  });
});

describe("MainLayout sidebar", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    application = null;
    applicationLoading = false;
    auth.isLoading = false;
    window.HTMLElement.prototype.hasPointerCapture ??= () => false;
    window.HTMLElement.prototype.scrollIntoView ??= () => {};
  });

  it("gives a plain account the posting tools, not carrier tools", () => {
    auth.user = { roles: ["shipper"] };
    renderWith();

    const hrefs = sidebarHrefs();
    expect(hrefs).toContain("/create");
    expect(hrefs).toContain("/listings/me");
    expect(hrefs).not.toContain("/carrier/trips");
    expect(hrefs).not.toContain("/carrier/offers");
  });

  it("gives an approved carrier the bidding tools, not the posting form", () => {
    auth.user = { roles: ["carrier"] };
    renderWith();

    const hrefs = sidebarHrefs();
    expect(hrefs).toContain("/carrier/offers");
    expect(hrefs).toContain("/carrier/trips");
    expect(hrefs).toContain("/carrier/withdrawals");
    expect(hrefs).not.toContain("/create");
  });

  it("gives a driver its execution surface plus trips, not bidding tools", () => {
    auth.user = { roles: ["driver"] };
    renderWith();

    const hrefs = sidebarHrefs();
    expect(hrefs).toContain("/driver/shipments");
    expect(hrefs).toContain("/carrier/trips");
    expect(hrefs).not.toContain("/carrier/offers");
    expect(hrefs).not.toContain("/create");
  });

  // "admin" is the strongest mode an admin+shipper account resolves to by
  // default (qualifiedAccessModes puts it first), so with nothing stored yet
  // this account's *default* view is the redirect in the next test, not the
  // ordinary sidebar. This test exercises the other real case: an admin who
  // has deliberately switched to "user" mode still gets a quick way back.
  it("shows the admin-panel shortcut for an admin browsing in user mode", () => {
    auth.user = { roles: ["shipper", "admin"] };
    window.localStorage.setItem(ACTIVE_ACCESS_KEY, "user");
    renderWith();

    expect(sidebarHrefs()).toContain("/admin/expedion");
  });

  it("never shows the shortcut for a non-admin", () => {
    auth.user = { roles: ["shipper"] };
    window.localStorage.setItem(ACTIVE_ACCESS_KEY, "user");
    renderWith();

    expect(sidebarHrefs()).not.toContain("/admin/expedion");
  });

  // The actual "on admin is only admin dashboard" requirement: an admin
  // account whose resolved mode is "admin" must not render the ordinary
  // sidebar at all — it redirects into the real admin dashboard instead.
  it("redirects out to the admin dashboard instead of rendering the ordinary sidebar", () => {
    auth.user = { roles: ["shipper", "admin"] };
    // Nothing stored: resolves to "admin", the strongest qualified mode.
    renderWith();

    expect(replace).toHaveBeenCalledWith("/admin/expedion");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  // roles_spec.md §5.1: the bounce used to send every staff role to
  // /admin/expedion, which the proxy then sent on to /home.
  it.each([
    ["operator", "/admin/bordereaux"],
    ["support", "/admin/support"],
    ["finance", "/admin/withdrawals"],
  ])("redirects %s in Admin mode to its own first page, %s", (role, landing) => {
    auth.user = { roles: ["shipper", role] };
    renderWith();

    expect(replace).toHaveBeenCalledWith(landing);
    expect(replace).not.toHaveBeenCalledWith("/admin/expedion");
  });

  // The desktop sidebar had no way into becoming a driver at all, while the
  // mobile bar did (become_driver_spec.md §3).
  it("offers a plain account « Become a driver », which opens the onboarding dialog", async () => {
    auth.user = { roles: ["shipper"] };
    renderWith();

    // The mobile bar renders beside the sidebar here; scope to the sidebar.
    const sidebar = within(screen.getByRole("complementary"));
    const entry = sidebar.getByRole("link", { name: "Become a driver" });
    expect(entry).toHaveAttribute("href", "/carrier/application");

    fireEvent.click(entry);

    expect(
      await screen.findByRole("dialog", { name: "Become a driver" })
    ).toBeInTheDocument();
  });

  it("shows where an existing application stands, and links to it", () => {
    auth.user = { roles: ["shipper"] };
    application = { status: "submitted" } as CarrierApplication;
    renderWith();

    const sidebar = within(screen.getByRole("complementary"));
    const entry = sidebar.getByRole("link", { name: /^My application\s*Submitted$/ });
    expect(entry).toHaveAttribute("href", "/carrier/application");
    expect(screen.queryByRole("link", { name: "Become a driver" })).not.toBeInTheDocument();
  });

  it("keeps the driver entry out of the Driver-mode lists", () => {
    auth.user = { roles: ["carrier", "driver"] };
    renderWith();

    expect(screen.queryByRole("link", { name: "Become a driver" })).not.toBeInTheDocument();
  });

  // The regroup (2.81.0): « Mon dossier » is a status page, so the driver
  // sidebar carries it only while there is something to resolve.
  it("leaves « My application » out of an approved driver's sidebar", () => {
    auth.user = { roles: ["carrier", "driver"] };
    application = { status: "approved" } as CarrierApplication;
    renderWith();

    expect(sidebarHrefs()).not.toContain("/carrier/application");
  });

  it.each(["suspended", "deregistered", "rejected"] as const)(
    "gives a %s driver « My application » back — it is their way to deregister or apply again",
    (status) => {
      auth.user = { roles: ["carrier", "driver"] };
      application = { status } as CarrierApplication;
      renderWith();

      expect(sidebarHrefs()).toContain("/carrier/application");
    }
  );

  it("does not offer the job board to a plain requester", () => {
    auth.user = { roles: ["shipper"] };
    renderWith();

    expect(sidebarHrefs()).not.toContain("/expedion");
  });

  it("offers the board to an applicant whose file is in review", () => {
    auth.user = { roles: ["shipper"] };
    application = { status: "submitted" } as CarrierApplication;
    renderWith();

    expect(sidebarHrefs()).toContain("/expedion");
  });

  it("groups the driver sidebar under Work, Money and Account", () => {
    auth.user = { roles: ["carrier", "driver"] };
    renderWith();

    const sidebar = within(screen.getByRole("complementary"));
    for (const heading of ["Work", "Money", "Account"]) {
      expect(sidebar.getByText(heading)).toBeInTheDocument();
    }
  });

  // 2.96.0 #36: the shell renders from the server's HTML now, before the
  // session or the driver application is known. Home is a link at once; the
  // entries whose presence and order depend on those answers are held rows,
  // never one set of links drawn and then replaced by another.
  it.each([
    ["the session", { session: true, application: false }],
    ["the driver application", { session: false, application: true }],
  ])("holds the role-dependent entries while %s loads", (_, loading) => {
    auth.user = loading.session ? null : { roles: ["shipper"] };
    auth.isLoading = loading.session;
    applicationLoading = loading.application;
    renderWith();

    const aside = screen.getByRole("complementary");
    // The logo opens the public website (client feedback 2026-11-25); Home is
    // the nav's own link.
    expect(within(aside).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/",
      "/home",
    ]);
    expect(aside.querySelectorAll("[data-nav-slot]").length).toBeGreaterThan(0);
  });

  it("keeps Home the same element once the entries arrive", () => {
    auth.user = null;
    auth.isLoading = true;
    const { rerender } = renderWith();
    const aside = within(screen.getByRole("complementary"));
    const home = aside.getByRole("link", { name: "Home" });

    auth.user = { roles: ["shipper"] };
    auth.isLoading = false;
    rerender(
      <NextIntlClientProvider locale="en" messages={withSidebarCopy(en)}>
        <AccessModeProvider>
          <MainLayout>content</MainLayout>
        </AccessModeProvider>
      </NextIntlClientProvider>
    );

    expect(aside.getByRole("link", { name: "Home" })).toBe(home);
    expect(screen.getByRole("complementary").querySelectorAll("[data-nav-slot]")).toHaveLength(0);
    expect(sidebarHrefs()).toContain("/listings/me");
  });
});
