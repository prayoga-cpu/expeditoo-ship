"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * The bars that give way to the page (2026-12-02: « auto hide the navbar and
 * topbar once the user scrolls down, scroll up to get navigation »).
 *
 * Below `lg` the top bar and the tab bar are chrome that takes ~140 px of a
 * 700 px phone. Scrolling down hides both; the smallest scroll back up brings
 * them back — the pattern of a feed app. From `lg` there is a sidebar and
 * room, and nothing moves.
 *
 * One hook, one attribute: the shell sets `data-chrome="hidden"` on its root
 * (a `group/shell`), and the two bars read it with `group-data-[chrome=hidden]/shell:`
 * — `ChromeCollapse` for the top bar, `FLOATING_NAV_OUTER` for the tab bar —
 * so `BottomNav`, `DriverBottomNav` and `AdminBottomNav` needed no change.
 *
 * Traps, each one met on the way:
 *  - **Collapsing the top bar resizes `<main>`**, which clamps `scrollTop` at
 *    the bottom of a page and fires a scroll event pointing *up* — which would
 *    bring the bar back, which would resize again. Scroll events inside the
 *    transition are only recorded, never acted on (`SETTLE_MS`).
 *  - **A page that fits once the bar is gone cannot scroll**, so hiding it
 *    would strand the user with no way to bring it back. Under
 *    `MIN_SCROLLABLE` px of scroll the bars stay.
 *  - **iOS rubber-banding** reports a negative `scrollTop` at the top and an
 *    over-large one at the bottom; both are clamped before comparing.
 *  - **Keyboard focus on a hidden bar** reveals it (`onFocusCapture`), and the
 *    collapsed top bar is `inert` so a Tab never lands on something invisible.
 *    Focus on a field in the page does *not* — typing must not move the page.
 *
 * The same listener says whether the page has left its top (`scrolled`), at
 * every width. The top bar has no line under it since 2.130.0: it **lifts**
 * once content is under it — `data-lifted` on the root, read by `CHROME_LIFT`
 * (a shadow) and `CHROME_BAR` (in dark mode, one tone lighter). A bar that is
 * hidden is never lifted, so nothing is cast by a collapsed box
 * (page_surfaces_spec.md §3).
 *
 * And **a new page starts at its top.** The shells keep one `<main>` across
 * pages, and Next only scrolls it when the new page's first node is out of
 * view — which a loader a few pixels taller than the screen is not. Chromium's
 * scroll anchoring then pulls the scroller back to where the *previous* page
 * was the moment the loader gives way to content: a page opened from the phone
 * menu showed its middle. Setting the offset to 0 ourselves ends it (anchoring
 * never acts at offset 0). In the layout phase, so a page that places itself —
 * a conversation opening on its last message, in a passive effect — still
 * wins; and never over a `#fragment`, which is Next's to honour.
 */
const COMPACT = "(max-width: 1023.98px)";
const HIDE_AFTER = 64;
const HIDE_TRAVEL = 10;
const SHOW_TRAVEL = 8;
const MIN_SCROLLABLE = 200;
const SETTLE_MS = 380;
const SCROLLED_AFTER = 4;

/**
 * The top bar's edge, drawn only while content is under it: a soft shadow, on
 * the wrapper that is not clipped. No line, in either theme.
 */
export const CHROME_LIFT =
  "relative z-40 group-data-[lifted=true]/shell:shadow-[0_1px_2px_rgba(15,23,40,0.08),0_6px_12px_-8px_rgba(15,23,40,0.22)] dark:group-data-[lifted=true]/shell:shadow-[0_8px_16px_-8px_rgba(0,0,0,0.8)]";

/**
 * The top bar's ground: the page's own tint. A shadow barely shows on a dark
 * page, so in dark mode a lifted bar also goes to the popover tone — one step
 * above a card, so it reads against the page *and* against a card passing
 * under it.
 */
export const CHROME_BAR =
  "bg-background motion-safe:transition-[background-color] motion-safe:duration-200 dark:group-data-[lifted=true]/shell:bg-popover";

export function useScrollChrome() {
  // A callback ref held in state, not a ref object: `MainLayout` shows a loader
  // instead of its shell while the access mode settles, so `<main>` can mount
  // after this hook did, and the listener must follow it.
  const [main, mainRef] = useState<HTMLElement | null>(null);
  const pathname = usePathname();
  // Keyed by the page, so a new page starts with its bars shown without an
  // effect having to reset state after the fact.
  const [state, setState] = useState<{ path: string | null; hidden: boolean }>({
    path: pathname,
    hidden: false,
  });
  const hidden = state.path === pathname && state.hidden;
  const [depth, setDepth] = useState<{ path: string | null; scrolled: boolean }>({
    path: pathname,
    scrolled: false,
  });
  const scrolled = depth.path === pathname && depth.scrolled;

  // A new page starts at its top (see above). Not on the first page of a
  // visit, whose position is the browser's.
  const arrivedAt = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!main) return;
    const from = arrivedAt.current;
    arrivedAt.current = pathname;
    if (from === null || from === pathname) return;
    if (window.location.hash) return;
    main.scrollTop = 0;
  }, [main, pathname]);

  useEffect(() => {
    const el = main;
    if (!el) return;
    const query = window.matchMedia(COMPACT);
    let last = Math.max(0, el.scrollTop);
    let anchor = last;
    let direction = 0;
    let settleUntil = 0;
    let frame = 0;

    const set = (next: boolean) => {
      setState((prev) => {
        if (prev.path === pathname && prev.hidden === next) return prev;
        settleUntil = performance.now() + SETTLE_MS;
        return { path: pathname, hidden: next };
      });
    };

    const read = () => {
      frame = 0;
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      const top = Math.min(Math.max(0, el.scrollTop), max);
      const past = top > SCROLLED_AFTER;
      setDepth((prev) =>
        prev.path === pathname && prev.scrolled === past ? prev : { path: pathname, scrolled: past }
      );
      if (!query.matches || max < MIN_SCROLLABLE || top <= SHOW_TRAVEL) {
        set(false);
        last = anchor = top;
        return;
      }
      if (performance.now() < settleUntil) {
        last = anchor = top;
        return;
      }
      const delta = top - last;
      if (delta !== 0) {
        const next = delta > 0 ? 1 : -1;
        if (next !== direction) {
          direction = next;
          anchor = last;
        }
      }
      const travel = top - anchor;
      if (direction > 0 && travel > HIDE_TRAVEL && top > HIDE_AFTER) set(true);
      else if (direction < 0 && -travel > SHOW_TRAVEL) set(false);
      last = top;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    query.addEventListener("change", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      query.removeEventListener("change", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [main, pathname]);

  const rootProps = {
    "data-chrome": hidden ? "hidden" : "shown",
    "data-lifted": scrolled && !hidden ? "true" : "false",
    onFocusCapture: (event: FocusEvent<HTMLElement>) => {
      if (hidden && (event.target as HTMLElement).closest("header, nav")) {
        setState({ path: pathname, hidden: false });
      }
    },
  } as const;

  return { mainRef, hidden, scrolled, rootProps };
}

/**
 * The top bar's row, collapsing to nothing so the page takes its height. A grid
 * track animates 1fr → 0fr; nothing is measured. Below `lg` only: the same
 * attribute does nothing on a desktop, where the hook never sets it.
 */
export function ChromeCollapse({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return (
    <div
      className={`${CHROME_LIFT} grid grid-rows-[1fr] motion-safe:transition-[grid-template-rows,box-shadow] motion-safe:duration-300 motion-safe:ease-out max-lg:group-data-[chrome=hidden]/shell:grid-rows-[0fr]`}
    >
      <div className="min-h-0 overflow-hidden" inert={hidden || undefined}>
        {children}
      </div>
    </div>
  );
}
