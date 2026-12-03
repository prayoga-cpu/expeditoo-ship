import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * client_feedback_2026_10_spec.md §10, mobile_density_spec.md §9. The bars
 * float as capsules (FloatingNav.tsx) 12px above the iOS safe-area inset, and
 * each shell pads its scroller by what the bar really covers: the capsule's
 * measured height (`--bottom-bar-height`, written by `useBottomBarHeight`),
 * the 12px of air, an 8px gap and the inset — `--bottom-bar-reserve`. It was a
 * fixed 88px: 6px more than the carrier's bar needed, and short of the
 * requester's while « Mes demandes » took two lines (it is « Demandes » now). jsdom has no
 * `env(safe-area-inset-bottom)`, so this pins the classes rather than a layout.
 */

const FLOAT_GAP = "pb-[calc(12px_+_env(safe-area-inset-bottom))]";
const SHELL_PADDING = "pb-[var(--bottom-bar-reserve)]";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const BARS = [
  "src/components/BottomNav.tsx",
  "src/features/app/driver/ui/DriverBottomNav.tsx",
  "src/features/app/admin/ui/AdminBottomNav.tsx",
];

const SHELLS = [
  "src/components/layouts/MainLayout.tsx",
  "src/features/app/driver/ui/DriverLayout.tsx",
  "src/features/app/admin/ui/AdminLayout.tsx",
];

describe("bottom bars and the iOS safe area", () => {
  it("the floating capsule lifts itself above the inset", () => {
    expect(read("src/components/layouts/FloatingNav.tsx")).toContain(FLOAT_GAP);
  });

  it.each(BARS)("%s is drawn by the shared floating capsule", (path) => {
    expect(read(path)).toMatch(/FloatingNav|FLOATING_NAV_OUTER/);
  });

  it.each([
    "src/components/layouts/FloatingNav.tsx",
    "src/features/app/admin/ui/AdminBottomNav.tsx",
  ])("%s measures its capsule for the shells", (path) => {
    expect(read(path)).toContain("useBottomBarHeight(");
  });

  it("reserves the capsule, its 12px of air, an 8px gap and the inset", () => {
    const css = read("src/app/globals.css");
    expect(css).toMatch(/--bottom-bar-height:\s*58px;/);
    expect(css).toContain(
      "--bottom-bar-reserve: calc(var(--bottom-bar-height) + 20px + env(safe-area-inset-bottom));"
    );
  });

  // MOBILE-UI.md: the bar is at most 60px tall on a phone (OWNER-2). The
  // capsule is 48px items + 2 x 4px padding + 2px border = 58px; from `sm` its
  // padding is the 6px it always had, so a tablet's bar does not change.
  it("keeps the capsule at 58px on a phone and its 6px padding from sm", () => {
    const source = read("src/components/layouts/FloatingNav.tsx");
    expect(source).toMatch(/FLOATING_NAV_CAPSULE =\s*"[^"]*\bp-1\.5 max-sm:p-1\b/);
    expect(source).toContain("min-h-12");
  });

  it.each(SHELLS)("%s pads its scroller by the reserve", (path) => {
    const source = read(path);
    expect(source).toContain(SHELL_PADDING);
    expect(source).not.toContain("pb-[88px]");
    expect(source).not.toContain("calc(88px");
  });

  it("stands the impersonation banner on the same reserve", () => {
    const source = read("src/components/ImpersonationBanner.tsx");
    expect(source).toContain("bottom-[var(--bottom-bar-reserve)]");
    expect(source).not.toContain("88px");
  });
});
