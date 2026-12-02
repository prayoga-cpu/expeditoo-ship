"use client";

import { useEffect, useState, type FocusEvent, type ReactNode } from "react";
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
 */
const COMPACT = "(max-width: 1023.98px)";
const HIDE_AFTER = 64;
const HIDE_TRAVEL = 10;
const SHOW_TRAVEL = 8;
const MIN_SCROLLABLE = 200;
const SETTLE_MS = 380;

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
    onFocusCapture: (event: FocusEvent<HTMLElement>) => {
      if (hidden && (event.target as HTMLElement).closest("header, nav")) {
        setState({ path: pathname, hidden: false });
      }
    },
  } as const;

  return { mainRef, hidden, rootProps };
}

/**
 * The top bar's row, collapsing to nothing so the page takes its height. A grid
 * track animates 1fr → 0fr; nothing is measured. Below `lg` only: the same
 * attribute does nothing on a desktop, where the hook never sets it.
 */
export function ChromeCollapse({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return (
    <div
      className="grid grid-rows-[1fr] motion-safe:transition-[grid-template-rows] motion-safe:duration-300 motion-safe:ease-out max-lg:group-data-[chrome=hidden]/shell:grid-rows-[0fr]"
    >
      <div className="min-h-0 overflow-hidden" inert={hidden || undefined}>
        {children}
      </div>
    </div>
  );
}
