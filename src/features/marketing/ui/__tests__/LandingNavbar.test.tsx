import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../../messages/en.json";
import fr from "../../../../../messages/fr.json";
import { LandingNavbar } from "../LandingNavbar";

/**
 * Client feedback of 19 Nov 2026, #27: below 640px the header showed no
 * « Connexion » at all and no « Inscription » anywhere. Tailwind's classes are
 * what decide which control a width gets, and jsdom has no layout, so the
 * visible set at each width is read from them.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const auth = { isAuthenticated: false, isLoading: false };
vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));

vi.mock("@/components/providers/LocaleProvider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), isLoading: false }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

function renderNavbar(locale: "en" | "fr" = "en") {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : fr}>
      <LandingNavbar />
    </NextIntlClientProvider>
  );
}

/** Which widths an element shows at, from the display utilities it carries. */
function visibleFrom(element: HTMLElement) {
  const classes = element.className.split(/\s+/);
  return {
    phone: !classes.includes("hidden"),
    desktop: !classes.includes("sm:hidden"),
  };
}

beforeEach(() => {
  auth.isAuthenticated = false;
  auth.isLoading = false;
});

afterEach(() => vi.clearAllMocks());

describe("LandingNavbar, signed out", () => {
  it("shows one « Log in / Sign up » control on a phone, straight to /signin", () => {
    renderNavbar();

    const combined = screen.getByRole("link", { name: "Log in / Sign up" });
    expect(combined).toHaveAttribute("href", "/signin");
    expect(visibleFrom(combined)).toEqual({ phone: true, desktop: false });
  });

  it("is a plain link, not the carrier flow's animated button", () => {
    renderNavbar();

    expect(
      screen.getByRole("link", { name: "Log in / Sign up" }).tagName
    ).toBe("A");
  });

  it("separates the two doors from `sm` up, and hides them on a phone", () => {
    renderNavbar();

    const login = screen.getByRole("link", { name: "Log in" });
    const signUp = screen.getByRole("link", { name: "Sign up" });

    expect(login).toHaveAttribute("href", "/signin");
    expect(signUp).toHaveAttribute("href", "/signup");
    expect(visibleFrom(login)).toEqual({ phone: false, desktop: true });
    expect(visibleFrom(signUp)).toEqual({ phone: false, desktop: true });
  });

  it("shows « Become a carrier » on its own in the bar, outlined, outside every group", () => {
    renderNavbar();

    // A link, not the carrier flow's animated button, and visible with every group closed (2.107.0).
    expect(screen.queryByRole("button", { name: "Become a carrier" })).not.toBeInTheDocument();
    const cta = within(screen.getByRole("navigation", { name: "Principal" })).getByRole("link", { name: "Become a carrier" });
    expect(cta).toHaveAttribute("href", "/carrier/application");
    // Outlined: « Sign up » stays the bar's one filled button.
    expect(cta.className).toMatch(/\bborder\b/);
    expect(cta.className).not.toMatch(/(^|\s)bg-/);
    fireEvent.click(screen.getByRole("button", { name: "I carry" }));
    expect(screen.getAllByRole("link", { name: "Become a carrier" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Carriers" })).toHaveAttribute("href", "/devenir-transporteur");
  });

  it("says it in French", () => {
    renderNavbar("fr");

    expect(
      screen.getByRole("link", { name: "Connexion / Inscription" })
    ).toHaveAttribute("href", "/signin");
    expect(screen.getByRole("link", { name: "Connexion" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Inscription" })).toHaveAttribute(
      "href",
      "/signup"
    );
  });

  it("lets the combined label wrap to two lines, which is what fits 360px", () => {
    renderNavbar();

    const combined = screen.getByRole("link", { name: "Log in / Sign up" });
    expect(combined.className).toMatch(/whitespace-normal/);
    expect(combined.className).toMatch(/w-\[5\.5rem\]/);
  });
});

describe("LandingNavbar, grouped (2.105.0)", () => {
  const group = (name: string) => screen.getByRole("button", { name });

  it("shows three groups, not a row of loose links", () => {
    renderNavbar();
    const bar = screen.getByRole("navigation", { name: "Principal" });
    expect(within(bar).getAllByRole("button").map((b) => b.textContent)).toEqual(["I ship", "I carry", "Resources"]);
    // The one loose link is the carrier's way in.
    expect(within(bar).getAllByRole("link").map((l) => l.textContent)).toEqual(["Become a carrier"]);
    for (const name of ["I ship", "I carry", "Resources"]) expect(group(name)).toHaveAttribute("aria-expanded", "false");
  });

  it("lists everything in the groups, so nothing has to be in the bar", () => {
    renderNavbar();
    const hrefs: Record<string, string[]> = {};
    for (const name of ["I ship", "I carry", "Resources"]) {
      fireEvent.click(group(name));
      hrefs[name] = within(screen.getByRole("navigation", { name: "Principal" }))
        .getAllByRole("link")
        .map((l) => l.getAttribute("href")!)
        .filter((href) => href !== "/carrier/application");
      fireEvent.click(group(name));
    }
    expect(hrefs["I ship"]).toEqual(["/create", "/#how", "/#recent", "/transport", "/auction-houses"]);
    expect(hrefs["I carry"]).toEqual(["/devenir-transporteur", "/verification", "/blog/devenir-transporteur-occasionnel"]);
    expect(hrefs.Resources).toEqual(["/outils-gratuits", "/calcul-volume-demenagement", "/blog", "/help", "/changelog", "/contact"]);
  });

  it("links the blog from the Resources group, signed out and signed in", () => {
    for (const signedIn of [false, true]) {
      auth.isAuthenticated = signedIn;
      const { unmount } = renderNavbar();
      fireEvent.click(group("Resources"));
      expect(screen.getByRole("link", { name: "Blog & guides" })).toHaveAttribute("href", "/blog");
      unmount();
    }
  });

  it("opens one group at a time on click, and closes it on a second click", () => {
    renderNavbar();
    fireEvent.click(group("I ship"));
    expect(group("I ship")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Create a request" })).toHaveAttribute("href", "/create");
    fireEvent.click(group("I ship"));
    expect(group("I ship")).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on Escape, on a click outside, and when a link is chosen", () => {
    renderNavbar();
    fireEvent.click(group("Resources"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(group("Resources")).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(group("Resources"));

    fireEvent.click(group("Resources"));
    fireEvent.pointerDown(document.body);
    expect(group("Resources")).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(group("Resources"));
    fireEvent.click(screen.getByRole("link", { name: "Help" }));
    expect(group("Resources")).toHaveAttribute("aria-expanded", "false");
  });

  it("opens on a mouse hover and closes when it leaves, but not for a touch", () => {
    renderNavbar();
    const wrapper = group("I ship").parentElement!;
    fireEvent.pointerEnter(wrapper, { pointerType: "touch" });
    expect(group("I ship")).toHaveAttribute("aria-expanded", "false");
    fireEvent.pointerEnter(wrapper, { pointerType: "mouse" });
    expect(group("I ship")).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerLeave(wrapper, { pointerType: "mouse" });
    expect(group("I ship")).toHaveAttribute("aria-expanded", "false");
  });

  it("is a bar from `xl` only: below it the burger menu carries everything", () => {
    renderNavbar();
    expect(screen.getByRole("navigation", { name: "Principal" }).className).toMatch(/\bhidden\b.*\bxl:flex\b/);
  });
});

describe("LandingNavbar, 2.97.0 floating bar", () => {
  it("keeps the language and theme controls in the bar from `lg`, and in the menu below it", () => {
    renderNavbar();

    const language = screen.getByRole("group", { name: "Language" });
    const holder = language.parentElement as HTMLElement;
    expect(holder.className.split(/\s+/)).toEqual(expect.arrayContaining(["hidden", "lg:flex"]));
    expect(screen.getByRole("button", { name: "Open the menu" })).toBeInTheDocument();
  });
});

describe("LandingNavbar, signed in", () => {
  it("keeps today's « My account » and offers neither sign-in door", () => {
    auth.isAuthenticated = true;
    renderNavbar();

    const openApp = screen.getByRole("link", { name: "My account" });
    expect(openApp).toHaveAttribute("href", "/home");
    // Since 2.97.0 the preferences moved into the menu, which left a phone
    // room for the one door that matters.
    expect(visibleFrom(openApp)).toEqual({ phone: true, desktop: true });
    expect(screen.queryByText("Log in / Sign up")).not.toBeInTheDocument();
    expect(screen.queryByText("Log in")).not.toBeInTheDocument();
    expect(screen.queryByText("Sign up")).not.toBeInTheDocument();
    // The client asked for the way in to the application page beside
    // « Carriers » (1 Dec) — signed in too: the page shows an applicant's status.
    // It stands on its own in the bar since 2.107.0.
    expect(screen.getByRole("link", { name: "Become a carrier" })).toHaveAttribute(
      "href",
      "/carrier/application"
    );
  });
});
