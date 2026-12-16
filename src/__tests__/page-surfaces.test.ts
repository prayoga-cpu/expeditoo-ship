import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The owner's two rules of 2026-12-14 (page_surfaces_spec.md): the page is
 * never plain white nor black, and the shell draws no line under its top bar
 * or beside its sidebar. jsdom has no layout and no stylesheet, so both are
 * pinned on the source — the browser check is what looked at them.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const css = read("src/app/globals.css");

/** One custom property's value inside the first block opened by `selector`. */
function token(selector: string, name: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} block`).toBeGreaterThan(-1);
  const block = css.slice(start, css.indexOf("\n}", start));
  const match = block.match(new RegExp(`\\n\\s*${name}:\\s*([^;]+);`));
  expect(match, `${name} in ${selector}`).not.toBeNull();
  return match![1].trim();
}

/** The lightness of an `oklch(L C h)` value. */
const lightness = (value: string) => Number(value.match(/^oklch\(([\d.]+)/)![1]);

describe("the page's ground", () => {
  it("is a tint in light mode, never pure white", () => {
    const page = token(":root", "--background");
    expect(page).not.toBe("oklch(1 0 0)");
    expect(lightness(page)).toBeLessThan(0.98);
    expect(lightness(page)).toBeGreaterThan(0.94);
    // …and a card is white on top of it.
    expect(token(":root", "--card")).toBe("oklch(1 0 0)");
  });

  it("is a dark grey in dark mode, never black, with each surface a step lighter", () => {
    const page = lightness(token(".dark", "--background"));
    const card = lightness(token(".dark", "--card"));
    const popover = lightness(token(".dark", "--popover"));
    expect(page).toBeGreaterThanOrEqual(0.18);
    expect(card).toBeGreaterThan(page);
    expect(popover).toBeGreaterThan(card);
  });

  it("keeps muted apart from the page it sits on", () => {
    expect(lightness(token(":root", "--muted"))).toBeLessThan(
      lightness(token(":root", "--background")) - 0.02
    );
  });

  it("is the same two grounds on the site's inner pages", () => {
    expect(css).toMatch(/\.lp \{\s*--lp-bg: #f0f4f9;/);
    expect(css).toMatch(/\.dark \.lp \{\s*--lp-bg: #121416;/);
  });
});

const SHELLS = [
  "src/components/layouts/MainLayout.tsx",
  "src/features/app/driver/ui/DriverLayout.tsx",
  "src/features/app/admin/ui/AdminLayout.tsx",
];
const FRAMES = [
  "src/components/layouts/VisitorFrame.tsx",
  "src/features/app/create/ui/GuestRequestFrame.tsx",
];

/** Every opening tag of `name` in a file, as written. */
const tags = (source: string, name: string) =>
  source.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];

describe("the shell's chrome", () => {
  it("draws no line under a top bar, in any of the five frames", () => {
    for (const path of [...SHELLS, ...FRAMES]) {
      const headers = tags(read(path), "header");
      expect(headers.length, `${path} has a <header>`).toBeGreaterThan(0);
      for (const header of headers) {
        expect(header, path).not.toMatch(/\bborder-[bt]\b/);
        expect(header, path).not.toContain("border-border");
      }
    }
  });

  it("draws no line beside the sidebar", () => {
    const [aside] = tags(read("src/components/layouts/SidebarRail.tsx"), "aside");
    expect(aside).toBeDefined();
    // The tag's classes are on the lines that follow it.
    const source = read("src/components/layouts/SidebarRail.tsx");
    const from = source.indexOf("<aside");
    const opening = source.slice(from, source.indexOf("\n    >", from));
    expect(opening).not.toMatch(/\bborder-[rl]\b/);
    expect(opening).toContain("bg-background");
  });

  it("puts every shell's top bar on the page's tint, lifted only by the hook", () => {
    for (const path of SHELLS) {
      const source = read(path);
      const [header] = tags(source, "header");
      expect(header, path).toContain("CHROME_BAR");
      expect(header, path).not.toContain("bg-card");
      expect(source, path).toContain("<ChromeCollapse");
    }
    const visitor = read("src/components/layouts/VisitorFrame.tsx");
    expect(visitor).toContain("CHROME_BAR");
    expect(visitor).toContain("CHROME_LIFT");
  });

  it("lifts on a shadow and a tone, never on a hairline", () => {
    const hook = read("src/components/layouts/use-scroll-chrome.tsx");
    const lift = hook.match(/export const CHROME_LIFT =\s*"([^"]+)"/)![1];
    const bar = hook.match(/export const CHROME_BAR =\s*"([^"]+)"/)![1];
    expect(lift).toContain("group-data-[lifted=true]/shell:shadow-");
    expect(lift).toContain("dark:group-data-[lifted=true]/shell:shadow-");
    // A `0_1px_0_<colour>` shadow is a line by another name.
    expect(lift).not.toMatch(/_1px_0_var\(/);
    expect(lift).not.toContain("border");
    expect(bar).toContain("bg-background");
    expect(bar).toContain("dark:group-data-[lifted=true]/shell:bg-popover");
    // A hidden bar is not lifted: the attribute itself says so.
    expect(hook).toContain('"data-lifted": scrolled && !hidden ? "true" : "false"');
  });

  it("marks the current page with a tonal pill, as the phone's bar does", () => {
    const rail = read("src/components/layouts/SidebarRail.tsx");
    const tone = rail.slice(rail.indexOf("const DEFAULT_TONE"), rail.indexOf("};", rail.indexOf("const DEFAULT_TONE")));
    expect(tone).toMatch(/active: "tone-info\b/);
    expect(tone).not.toContain("bg-primary");
  });

  it("keeps a count on the current row readable: nothing is drawn for a solid blue row any more", () => {
    for (const path of [...SHELLS, "src/components/layouts/SidebarRail.tsx"]) {
      const source = read(path);
      // White ink, or a white veil, on what is now a pale pill.
      expect(source, path).not.toContain("bg-primary-foreground/");
      expect(source, path).not.toMatch(/active\s*\?\s*"[^"]*text-primary-foreground/);
    }
  });
});

describe("pinned form actions (2.131.0)", () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
  const primitive = read("src/components/ui/pinned-actions.tsx");

  it("rests on the padded edge and follows the bottom menu", () => {
    expect(primitive).toContain("max-lg:bottom-[var(--pinned-bottom,var(--bottom-bar-reserve))]");
    expect(primitive).toContain("group-data-[chrome=hidden]/shell:translate-y-[var(--pinned-drop,0px)]");
    expect(primitive).toContain("max-lg:sticky");
  });

  it("is told by every padded shell where its edge is", () => {
    for (const p of [
      "src/components/layouts/MainLayout.tsx",
      "src/features/app/admin/ui/AdminLayout.tsx",
      "src/features/app/driver/ui/DriverLayout.tsx",
    ]) {
      const src = read(p);
      expect(src, p).toContain("[--pinned-bottom:0px]");
      expect(src, p).toContain("[--pinned-drop:var(--bottom-bar-reserve)]");
    }
  });

  it("carries the page forms a phone user fills", () => {
    for (const p of [
      "src/features/app/create/ui/JobForm.tsx",
      "src/features/app/carrier/ui/CarrierProfileForm.tsx",
      "src/features/app/carrier/ui/VehicleForm.tsx",
      "src/features/app/profile/ui/AddressForm.tsx",
    ]) {
      expect(read(p), p).toContain("<PinnedActions");
    }
  });
});
