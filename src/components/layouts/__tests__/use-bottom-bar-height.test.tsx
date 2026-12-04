import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BOTTOM_BAR_HEIGHT, useBottomBarHeight } from "../use-bottom-bar-height";

/**
 * mobile_density_spec.md §9: the bar writes its capsule's height on <html>,
 * and the shells' reserve is computed from it. jsdom has no layout and no
 * ResizeObserver, so both are stood in for.
 */
let height = 62;
let notify: (() => void) | null = null;
const disconnect = vi.fn();

class FakeResizeObserver {
  constructor(callback: () => void) {
    notify = callback;
  }
  observe() {}
  disconnect() {
    disconnect();
  }
}

function Capsule() {
  const ref = useRef<HTMLDivElement>(null);
  useBottomBarHeight(ref);
  return <div ref={ref} />;
}

const published = () => document.documentElement.style.getPropertyValue(BOTTOM_BAR_HEIGHT);

beforeEach(() => {
  height = 62;
  notify = null;
  disconnect.mockClear();
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ height }) as DOMRect
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.style.removeProperty(BOTTOM_BAR_HEIGHT);
});

describe("useBottomBarHeight", () => {
  it("publishes the capsule's height once it has rendered", () => {
    render(<Capsule />);
    expect(published()).toBe("62px");
  });

  it("follows the capsule when a label wraps, rounding up to a whole pixel", () => {
    render(<Capsule />);
    height = 69.3;
    notify?.();
    expect(published()).toBe("70px");
  });

  it("keeps the last height while the bar is hidden from lg", () => {
    render(<Capsule />);
    height = 0;
    notify?.();
    expect(published()).toBe("62px");
  });

  it("takes the height back when the bar goes, so the stylesheet's default applies", () => {
    const { unmount } = render(<Capsule />);
    unmount();
    expect(published()).toBe("");
    expect(disconnect).toHaveBeenCalled();
  });

  it("does nothing where ResizeObserver does not exist", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Capsule />);
    expect(published()).toBe("");
  });
});
