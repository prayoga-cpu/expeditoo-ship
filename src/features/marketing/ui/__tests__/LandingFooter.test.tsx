import { existsSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import en from "../../../../../messages/en.json";
import fr from "../../../../../messages/fr.json";
import { LandingFooter } from "../LandingFooter";
import { articleBySlug } from "@/content/blog";

/**
 * The footer is the site's only route into the legal and information pages,
 * and four of its ten links used to lead nowhere real — two pointed at the
 * sign-up call to action, "Contact" was a bare `mailto:`, and "Legal notice"
 * opened the terms of service. Those were all live links that looked fine.
 *
 * This asserts the thing a visual check cannot: that every internal href has a
 * page behind it on disk, and that no link has quietly reverted to `#cta`.
 */

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ isAuthenticated: false }),
}));

// Since 2.97.0 the footer's bottom line carries the language and theme
// controls, as the header does.
vi.mock("@/components/providers/LocaleProvider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), isLoading: false }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

const APP_DIR = join(process.cwd(), "src/app");

/** Route groups are invisible in a URL, so a path may live under any of them. */
const ROUTE_GROUPS = ["(marketing)", "(app)/(main)", ""];

function pageExists(pathname: string): boolean {
  // A guide is a `[slug]` page: it exists when that guide does.
  if (pathname.startsWith("/blog/")) return articleBySlug(pathname.slice(6)) !== undefined;
  return ROUTE_GROUPS.some((group) =>
    existsSync(join(APP_DIR, group, pathname, "page.tsx"))
  );
}

function renderFooter(messages: typeof en) {
  const onError = vi.fn();
  render(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      onError={onError}
      timeZone="Europe/Paris"
    >
      <LandingFooter />
    </NextIntlClientProvider>
  );
  return onError;
}

function footerLinks(): HTMLAnchorElement[] {
  const footer = screen.getByRole("contentinfo");
  return Array.from(footer.querySelectorAll("a"));
}

describe("LandingFooter", () => {
  it("renders every link in both catalogues without a missing key", () => {
    for (const messages of [en, fr]) {
      const onError = renderFooter(messages as typeof en);
      expect(onError).not.toHaveBeenCalled();
    }
  });

  it("points every internal link at a page that exists", () => {
    renderFooter(en);

    const missing = footerLinks()
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("/") && !href.startsWith("/#"))
      .filter((href) => !pageExists(href));

    expect(missing).toEqual([]);
  });

  it("points every anchor link at a section the landing page renders", () => {
    renderFooter(en);

    const anchors = footerLinks()
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("/#"))
      .map((href) => href.slice(2));

    expect(anchors.sort()).toEqual(["how", "recent"]);
  });

  it("uses no page as a stand-in for a missing one", () => {
    renderFooter(en);

    const hrefs = footerLinks().map((link) => link.getAttribute("href"));

    // `#cta` is the sign-up call to action. It was standing in for both the
    // verification and auction-house pages.
    expect(hrefs).not.toContain("/#cta");
    // "Legal notice" and "Terms" are different documents; French law does not
    // accept one in place of the other.
    expect(hrefs.filter((href) => href === "/terms")).toHaveLength(1);
    // No footer entry may be a raw mail link: a visitor with no mail client
    // configured has no way through.
    expect(hrefs.filter((href) => href?.startsWith("mailto:"))).toEqual([]);
  });

  it("groups the links in four columns: guides and help together, contact and the legal pages together", () => {
    renderFooter(en);

    const columns = screen.getAllByRole("navigation").map((nav) => nav.getAttribute("aria-label"));
    expect(columns).toEqual(["Send something", "Carry", "Resources", "Contact and legal"]);
    const hrefsOf = (name: string) =>
      Array.from(screen.getByRole("navigation", { name }).querySelectorAll("a")).map((link) => link.getAttribute("href"));
    // The blog has a column of its own (2.105.0): it sat as the last line of
    // « Send something », where a visitor looking for it did not find it.
    expect(hrefsOf("Resources")).toEqual(["/outils-gratuits", "/calcul-volume-demenagement", "/blog", "/transport", "/help", "/changelog"]);
    expect(hrefsOf("Contact and legal")).toEqual(["/contact", "/terms", "/legal-notice", "/privacy"]);
    expect(screen.getByRole("link", { name: "Blog & guides" })).toHaveAttribute("href", "/blog");
  });

  it("offers the language and theme controls", () => {
    renderFooter(en);

    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Theme" })).toBeInTheDocument();
  });

  it("opens the external Expedion link safely", () => {
    renderFooter(en);

    const external = footerLinks().filter((link) =>
      link.getAttribute("href")?.startsWith("http")
    );
    const expedion = external.filter((link) => !link.getAttribute("href")?.includes("prionation.io"));

    // Two outside links and no more: Expedion, and the builder's credit.
    expect(external).toHaveLength(2);
    expect(expedion).toHaveLength(1);
    expect(expedion[0].getAttribute("target")).toBe("_blank");
    expect(expedion[0].getAttribute("rel")).toContain("noreferrer");
  });

  it("credits PRIONATION with a link search engines can follow", () => {
    for (const [messages, label] of [
      [en, "Platform built and maintained by PRIONATION"],
      [fr, "Plateforme conçue et maintenue par PRIONATION"],
    ] as const) {
      const { unmount } = render(
        <NextIntlClientProvider locale="en" messages={messages as typeof en} timeZone="Europe/Paris">
          <LandingFooter />
        </NextIntlClientProvider>
      );
      const credit = screen.getByRole("link", { name: label });
      // The mocked visitor reads English, and prionation.io has /en and /fr.
      expect(credit.getAttribute("href")).toBe("https://www.prionation.io/en");
      expect(credit.getAttribute("target")).toBe("_blank");
      // `noopener` protects the opener; `nofollow` or `noreferrer` would
      // throw away the reason the credit is a link.
      expect(credit.getAttribute("rel")).toBe("noopener");
      unmount();
    }
  });
});
