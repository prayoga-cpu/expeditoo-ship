import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/help";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { ChromeCollapse, useScrollChrome } from "../use-scroll-chrome";

/**
 * jsdom has no layout, so the scroller's geometry is stubbed: a 2 000 px page
 * in a 600 px viewport unless a test says otherwise. Time is the fake clock's,
 * so the hook's settle window after a toggle can be stepped over.
 */
function Shell() {
  const chrome = useScrollChrome();
  return (
    <div data-testid="root" {...chrome.rootProps}>
      <ChromeCollapse hidden={chrome.hidden}>
        <header>
          <button>top bar</button>
        </header>
      </ChromeCollapse>
      <main ref={chrome.mainRef} data-testid="main" />
      <nav>
        <button>tab bar</button>
      </nav>
    </div>
  );
}

function stubMain(el: HTMLElement, scrollHeight = 2000) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: scrollHeight });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: 600 });
}

async function scrollTo(el: HTMLElement, top: number) {
  el.scrollTop = top;
  await act(async () => {
    el.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20); // the rAF that reads it
  });
}

const settle = () => act(async () => void vi.advanceTimersByTime(500));
const state = () => screen.getByTestId("root").getAttribute("data-chrome");

describe("useScrollChrome", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (cb: (time: number) => void) =>
      setTimeout(() => cb(performance.now()), 16) as unknown as number
    );
    vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    window.matchMedia = ((query: string) => ({
      matches: true, // below lg
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    pathname = "/help";
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts with both bars shown", () => {
    render(<Shell />);
    expect(state()).toBe("shown");
  });

  it("hides on a real scroll down, and shows on the smallest scroll back up", async () => {
    render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main);

    await scrollTo(main, 80);
    await scrollTo(main, 200);
    expect(state()).toBe("hidden");

    await settle();
    await scrollTo(main, 196);
    expect(state()).toBe("hidden"); // 4 px up is a twitch…
    await scrollTo(main, 186);
    expect(state()).toBe("shown"); // …10 px is a decision
  });

  it("never hides near the top of the page", async () => {
    render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main);
    await scrollTo(main, 30);
    await scrollTo(main, 60);
    expect(state()).toBe("shown");
  });

  it("never hides a page that would not scroll back up (under 200 px of scroll)", async () => {
    render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main, 700); // 100 px to scroll
    await scrollTo(main, 40);
    await scrollTo(main, 100);
    expect(state()).toBe("shown");
  });

  it("ignores the scroll events the collapse itself causes", async () => {
    render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main);
    await scrollTo(main, 80);
    await scrollTo(main, 200);
    expect(state()).toBe("hidden");
    // The bar's height returning to the page clamps scrollTop upward at once.
    await scrollTo(main, 150);
    expect(state()).toBe("hidden");
  });

  it("does nothing from lg, where the sidebar is the navigation", async () => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main);
    await scrollTo(main, 80);
    await scrollTo(main, 300);
    expect(state()).toBe("shown");
  });

  it("makes the collapsed top bar inert and brings the bars back for focus on them", async () => {
    const { container } = render(<Shell />);
    const main = screen.getByTestId("main");
    stubMain(main);
    await scrollTo(main, 80);
    await scrollTo(main, 200);
    expect(container.querySelector("header")!.parentElement).toHaveAttribute("inert");

    await act(async () => {
      screen.getByText("tab bar").focus();
    });
    expect(state()).toBe("shown");
  });

  /* The lift: the top bar's only edge since its line went (2.130.0). */
  describe("the lift", () => {
    const lifted = () => screen.getByTestId("root").getAttribute("data-lifted");
    const desktop = () => {
      window.matchMedia = ((query: string) => ({
        matches: false, // a desktop: nothing hides, the bar still lifts
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia;
    };

    it("is off at the top of a page and on once content is under the bar, at any width", async () => {
      desktop();
      render(<Shell />);
      const main = screen.getByTestId("main");
      stubMain(main);
      expect(lifted()).toBe("false");

      await scrollTo(main, 3);
      expect(lifted()).toBe("false");
      await scrollTo(main, 40);
      expect(lifted()).toBe("true");
      expect(state()).toBe("shown");
      await scrollTo(main, 0);
      expect(lifted()).toBe("false");
    });

    it("is never on for a hidden bar: a collapsed box must cast nothing", async () => {
      render(<Shell />);
      const main = screen.getByTestId("main");
      stubMain(main);

      await scrollTo(main, 40);
      expect(lifted()).toBe("true");
      await scrollTo(main, 80);
      await scrollTo(main, 200);
      expect(state()).toBe("hidden");
      expect(lifted()).toBe("false");

      await settle();
      await scrollTo(main, 186);
      expect(state()).toBe("shown");
      expect(lifted()).toBe("true");
    });
  });

  /* A new page starts at its top (page_surfaces_spec.md §3.2). */
  describe("a new page", () => {
    it("opens at its top, with the bar down, whatever the last page had scrolled to", async () => {
      const { rerender } = render(<Shell />);
      const main = screen.getByTestId("main");
      stubMain(main);
      await scrollTo(main, 40);
      expect(screen.getByTestId("root").getAttribute("data-lifted")).toBe("true");

      pathname = "/profile";
      rerender(<Shell />);
      expect(main.scrollTop).toBe(0);
      expect(screen.getByTestId("root").getAttribute("data-lifted")).toBe("false");
      expect(state()).toBe("shown");
    });

    it("leaves the first page of a visit where the browser put it", () => {
      const { rerender } = render(<Shell />);
      const main = screen.getByTestId("main");
      stubMain(main);
      main.scrollTop = 120;
      rerender(<Shell />); // the same page again
      expect(main.scrollTop).toBe(120);
    });

    it("leaves a #fragment to the router", async () => {
      const { rerender } = render(<Shell />);
      const main = screen.getByTestId("main");
      stubMain(main);
      await scrollTo(main, 300);

      window.location.hash = "#offer";
      try {
        pathname = "/listing/abc";
        rerender(<Shell />);
        expect(main.scrollTop).toBe(300);
      } finally {
        window.location.hash = "";
      }
    });
  });
});
