"use client";

import { useEffect, type RefObject } from "react";

/** The custom property the shells' reserve is computed from (globals.css). */
export const BOTTOM_BAR_HEIGHT = "--bottom-bar-height";

/**
 * Writes the phone bar's capsule height on `<html>`, where `globals.css`
 * turns it into `--bottom-bar-reserve`: the capsule, its 12px of air, an 8px
 * gap and the safe area. The shells pad `<main>` by that reserve and the
 * impersonation banner stands on it (mobile_density_spec.md §9).
 *
 * Measured rather than written down, because the capsule is not one height:
 * it is 58px on a phone and 62px from `sm` (its padding is 4px, then 6px)
 * while every label fits on one line, and 8px more once one takes two — the
 * admin's do, and a translation can change which. A fixed 88px was 1.3px short
 * of a bar that wrapped, and 6-10px more than the others needed. The reserve
 * follows the bar at every width where the bar shows, up to `lg`: on a tablet
 * it is the bar's own 62px plus 20, not the phone's.
 *
 * Hidden from `lg` (`display: none`), the capsule measures 0: the last height
 * is kept, and the shells reserve nothing there anyway (`lg:pb-0`).
 */
export function useBottomBarHeight(capsule: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = capsule.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;

    const publish = () => {
      const height = element.getBoundingClientRect().height;
      if (height > 0) root.style.setProperty(BOTTOM_BAR_HEIGHT, `${Math.ceil(height)}px`);
    };

    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty(BOTTOM_BAR_HEIGHT);
    };
  }, [capsule]);
}
