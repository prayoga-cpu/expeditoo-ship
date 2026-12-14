import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../../../messages/en.json";

/**
 * payout_safety_spec.md §5 — `/profile` no longer tells everyone to connect a
 * Stripe account to be paid "for items you sell or deliveries you make".
 *
 * The profile hook is the real one, with what it talks to mocked, so the case
 * also proves the page stopped reading the Stripe status that only the card
 * used. The assertions use literal text rather than message keys: the card's
 * keys are deleted from the catalogues by this release.
 */

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: "user-1",
      name: "Jean Dupont",
      email: "jean@example.com",
      image: null,
      isVerified: false,
    },
    session: null,
    isLoading: false,
  }),
}));
vi.mock("@/features/auth/hooks/useAuthActions", () => ({
  useAuthActions: () => ({ signOut: vi.fn() }),
}));
const nav = vi.hoisted(() => ({
  pathname: "/profile",
  roles: ["shipper", "carrier"] as string[],
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => nav.pathname,
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/auth-client", () => ({ authClient: { updateUser: vi.fn() } }));
vi.mock("@/features/app/admin/api/users.api", () => ({
  stopImpersonating: vi.fn(),
}));
vi.mock("../../hooks/useUserRoles", () => ({
  useUserRoles: () => ({ data: nav.roles, isLoading: false }),
}));
vi.mock("@/features/app/feedback/ui", () => ({ FeedbackDialog: () => null }));
// The e-mail card reads the session; it has its own suite (V3).
vi.mock("../ChangeEmailCard", () => ({ ChangeEmailCard: () => null }));
vi.mock("@/components/ui/page-loader", () => ({
  PageLoader: () => <div data-testid="loader" />,
  InlineLoader: () => <div data-testid="inline-loader" />,
}));
vi.mock("@/components/ui/lottie-loader", () => ({ LottieLoader: () => null }));

import { Profile } from "../Profile";

/** The saved addresses `GET /api/user/addresses` answers, set per test. */
let addressBook: unknown[] = [];

/** Every read the profile makes, answered; the URLs are what is asserted. */
const fetchSpy = vi.fn(async (url: string) => {
  const data = url.includes("/stats")
    ? { average: 4.5, total: 2, distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 } }
    : url.includes("/provider")
      ? { isOAuth: false, provider: null }
      : url === "/api/user/addresses"
        ? addressBook
        : null;
  return new Response(JSON.stringify({ success: true, data }));
});

beforeEach(() => {
  addressBook = [];
  nav.pathname = "/profile";
  nav.roles = ["shipper", "carrier"];
  fetchSpy.mockClear();
  vi.stubGlobal("fetch", fetchSpy);
  // The avatar dialog and the feedback tooltip are Radix primitives.
  window.HTMLElement.prototype.hasPointerCapture ??= () => false;
  window.HTMLElement.prototype.setPointerCapture ??= () => {};
  window.HTMLElement.prototype.releasePointerCapture ??= () => {};
  window.HTMLElement.prototype.scrollIntoView ??= () => {};
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderProfile() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Paris">
        <Profile />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("Profile", () => {
  it("shows no Stripe payout card", async () => {
    renderProfile();

    expect(
      await screen.findByRole("heading", { name: /Jean Dupont/ })
    ).toBeInTheDocument();
    // What the card said, to drivers and non-drivers alike.
    expect(screen.queryByText(/stripe/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/items you sell/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /payout/i })
    ).not.toBeInTheDocument();
  });

  it("no longer reads the Stripe status the card was built from", async () => {
    renderProfile();
    await screen.findByRole("heading", { name: /Jean Dupont/ });

    const urls = fetchSpy.mock.calls.map(([url]) => url);
    expect(urls.some((url) => url.includes("stripe-status"))).toBe(false);
    // The page's other reads still happen, so the absence above is not just a
    // harness that never fetched anything.
    expect(urls.some((url) => url.includes("/stats"))).toBe(true);
  });
});

// client_feedback_2026_10_spec.md §6 — « J'ai une demande » moved under
// « Contact & Aide », i.e. onto /profile/help; the quick links keep the way there.
describe("Profile — « J'ai une demande » lives on the help page", () => {
  it("is no longer a quick link of its own", async () => {
    renderProfile();
    await screen.findByRole("heading", { name: /Jean Dupont/ });

    expect(
      screen.queryByRole("button", { name: /I have a request/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: en.profile.quickLinks.contactHelp })
    ).toHaveAttribute("href", "/profile/help?from=profile");
  });
});

describe("Profile — the driver shell's quick links", () => {
  const earnings = () =>
    screen.queryByRole("link", { name: en.profile.quickLinks.earnings });

  it("sends a carrier's earnings link to « Mes gains », which exists", async () => {
    // It pointed at `/earnings`, a route that never existed. An approved
    // carrier is enrolled as their own driver (`enrolAsOwnDriver`), and the
    // driver shell lets in nobody without `driver`: this is the set it shows.
    nav.pathname = "/driver/profile";
    nav.roles = ["shipper", "carrier", "driver"];
    renderProfile();

    expect(await screen.findByRole("link", { name: en.profile.quickLinks.earnings })).toHaveAttribute(
      "href",
      "/carrier/withdrawals"
    );
  });

  it("shows a driver no pay at all", async () => {
    nav.pathname = "/driver/profile";
    nav.roles = ["driver"];
    renderProfile();

    await screen.findByRole("link", { name: en.profile.quickLinks.myReviews });
    expect(earnings()).toBeNull();
  });
});

// saved_addresses_spec.md §4.1 — the owner's screenshot read "No address set"
// with two addresses saved, and its button led only to « add ».
describe("Profile — the saved addresses card", () => {
  const saved = (id: string, label: string, over = {}) => ({
    id,
    label,
    street: `${id} rue`,
    city: "Saleux",
    zip: "80480",
    country: "France",
    isDefault: false,
    lat: 49.86,
    lng: 2.24,
    usedFor: null,
    ...over,
  });
  const card = async () => {
    // The section heading says the same word as the card's own title
    // (client feedback 2026-11-06, U04); the card is the one inside a card.
    const titles = await screen.findAllByText(en.profile.address.title);
    const title = titles.find((el) => el.closest("[data-slot=card]")) as HTMLElement;
    return title.closest("[data-slot=card]") as HTMLElement;
  };

  it("lists every saved address, none of them the default", async () => {
    addressBook = [
      saved("a1", "profile.address.labelPresets.work", { usedFor: "pickup" }),
      saved("a2", "home"),
    ];
    renderProfile();

    const addresses = await card();
    expect(await within(addresses).findByText("Work")).toBeInTheDocument();
    expect(within(addresses).getByText("Home")).toBeInTheDocument();
    expect(within(addresses).getByText(en.profile.address.usedFor.pickup)).toBeInTheDocument();
    expect(within(addresses).queryByText(en.profile.address.noAddress)).toBeNull();
    expect(within(addresses).getByRole("link", { name: /Work/ })).toHaveAttribute(
      "href",
      "/profile/addresses/a1/edit?returnUrl=/profile"
    );
  });

  it("shows three, and the rest behind a toggle", async () => {
    addressBook = ["a1", "a2", "a3", "a4"].map((id) => saved(id, `Place ${id}`));
    renderProfile();

    const addresses = await card();
    await within(addresses).findByText("Place a3");
    expect(within(addresses).queryByText("Place a4")).toBeNull();

    fireEvent.click(within(addresses).getByRole("button", { name: "Show all (4)" }));

    expect(within(addresses).getByText("Place a4")).toBeInTheDocument();
    expect(within(addresses).getByRole("button", { name: en.profile.address.showLess })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("adds a new address and manages the list from the card", async () => {
    addressBook = [saved("a1", "home")];
    renderProfile();

    const addresses = await card();
    await within(addresses).findByText("Home");
    const adds = within(addresses).getAllByRole("link", { name: en.profile.address.addNew });
    expect(adds.length).toBeGreaterThan(0);
    for (const add of adds) {
      expect(add).toHaveAttribute("href", "/profile/addresses/create?returnUrl=/profile");
    }
    expect(
      within(addresses).getByRole("link", { name: en.profile.address.manage })
    ).toHaveAttribute("href", "/profile/addresses");
  });

  it("says there is none, and still offers to add one", async () => {
    renderProfile();

    const addresses = await card();
    expect(await within(addresses).findByText(en.profile.address.noAddress)).toBeInTheDocument();
    expect(
      within(addresses).getAllByRole("link", { name: en.profile.address.addNew }).length
    ).toBeGreaterThan(0);
  });
});

// client feedback 2026-11-06, U04 — five headings, every link kept.
import { quickLinkGroups } from "../Profile";

describe("quickLinkGroups", () => {
  const hrefs = (links: { href: string }[]) => links.map((l) => l.href);

  it("gives a plain account no driver section, and « become a driver » under Account", () => {
    const groups = quickLinkGroups({ roles: ["shipper"], pathname: "/profile", hasApplication: false });
    expect(groups.driver).toEqual([]);
    expect(hrefs(groups.account)).toContain("/carrier/application");
    expect(hrefs(groups.account)).toEqual(
      expect.arrayContaining(["/profile/reviews", "/profile/payment-methods", "/profile/invoices", "/profile/help"])
    );
  });

  it("shows an applicant a driver section with their file", () => {
    const groups = quickLinkGroups({ roles: ["shipper"], pathname: "/profile", hasApplication: true });
    expect(hrefs(groups.driver)).toEqual(["/carrier/application"]);
    expect(hrefs(groups.account)).not.toContain("/carrier/application");
  });

  it("gives a driver the dashboard, the trips and the file under Driver", () => {
    const groups = quickLinkGroups({ roles: ["shipper", "driver"], pathname: "/profile", hasApplication: false });
    expect(hrefs(groups.driver)).toEqual(["/driver/dashboard", "/carrier/trips", "/carrier/application"]);
  });

  it("keeps the admin links for staff", () => {
    const groups = quickLinkGroups({ roles: ["shipper", "admin"], pathname: "/profile", hasApplication: false });
    expect(hrefs(groups.account)).toEqual(expect.arrayContaining(["/admin/expedion", "/admin/support"]));
  });
});
