import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/listing/abc" }));

import { VisitorFrame } from "../VisitorFrame";

// The frame listens to its scroller for the top bar's lift; jsdom has no
// matchMedia.
window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
})) as unknown as typeof window.matchMedia;

/** public_help_spec.md §4: a visitor is offered only what a visitor can open. */
describe("VisitorFrame", () => {
  it("links to the site, sign-in and sign-up, and nowhere behind a session", () => {
    const { container, getByText } = render(
      <VisitorFrame>
        <p>la page</p>
      </VisitorFrame>
    );

    const hrefs = Array.from(container.querySelectorAll("a"), (a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/",
      "/signin?callbackUrl=%2Flisting%2Fabc",
      "/signup?callbackUrl=%2Flisting%2Fabc",
    ]);
    expect(getByText("la page")).toBeInTheDocument();
  });

  it("scrolls inside a positioned <main>, as the shells do", () => {
    const { container } = render(<VisitorFrame>x</VisitorFrame>);

    expect(container.querySelector("main")).toHaveClass("relative", "overflow-y-auto");
  });
});
