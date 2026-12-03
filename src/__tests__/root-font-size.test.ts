import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The phone density standard (mobile_density_spec.md, 2.108.0). The root font
 * size is the browser's 16px at every width: the 17px rule below `lg` of
 * 2.94.0 is gone, because the owner asked for Instagram's proportions. jsdom
 * applies no media query, so this pins the source.
 */

const ROOT = process.cwd();
const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");

describe("the root font size", () => {
  it("is overridden nowhere: html and :root never set a font-size", () => {
    const rootSizes = css.match(/(?:html|:root)\s*\{[^}]*font-size:[^;]+;/g) ?? [];
    expect(rootSizes).toEqual([]);
    expect(css).not.toContain("106.25%");
  });

  it("does not use a range-syntax media query iOS Safari 15 cannot read", () => {
    expect(css).not.toMatch(/@media[^{]*\(\s*width\s*[<>]/);
  });

  it("says why it is 16px and cites the owner's request", () => {
    expect(css).toContain("2026-12-03");
    expect(css).toContain("mobile_density_spec.md");
  });
});

describe("what must hold with it", () => {
  it("keeps the shells' bottom-bar reserve in pixels, measured from the bar", () => {
    for (const path of [
      "src/components/layouts/MainLayout.tsx",
      "src/features/app/driver/ui/DriverLayout.tsx",
      "src/features/app/admin/ui/AdminLayout.tsx",
    ]) {
      expect(readFileSync(join(ROOT, path), "utf8")).toContain(
        "pb-[var(--bottom-bar-reserve)]"
      );
    }
    // The reserve is pixels plus the inset (mobile_density_spec.md §9), and no
    // rem override re-reads the shells' class at another size.
    expect(css).toContain(
      "--bottom-bar-reserve: calc(var(--bottom-bar-height) + 20px + env(safe-area-inset-bottom));"
    );
    expect(css).not.toContain("pb-\\[var\\(--bottom-bar-reserve");
  });

  it("keeps form inputs at 16px on a phone, where iOS zooms under it", () => {
    const input = readFileSync(join(ROOT, "src/components/ui/input.tsx"), "utf8");
    expect(input).toMatch(/\btext-base\b/);
    expect(input).toContain("md:text-sm");
  });

  it("lets no text box shrink its text under 16px on a phone", () => {
    // A caller's bare `text-sm` / `text-xs` replaces the primitive's
    // `text-base` at every width (cn() merges them), so it must give 16px back
    // below `sm` itself. Until 2.111.0 three did not: the conversation search,
    // the phone field's country search and the address form's « Complément
    // d'adresse ».
    const files = (at: string): string[] =>
      readdirSync(at).flatMap((name) => {
        const path = join(at, name);
        if (statSync(path).isDirectory()) return name === "__tests__" ? [] : files(path);
        return name.endsWith(".tsx") ? [path] : [];
      });
    const offenders = ["src/features", "src/components", "src/app"]
      .flatMap((dir) => files(join(ROOT, dir)))
      .flatMap((file) => {
        const source = readFileSync(file, "utf8");
        // Always self-closing here; a prop may hold an arrow's `>`. A box that
        // takes no typing (a checkbox, a file picker…) cannot zoom the page.
        const classes = [...source.matchAll(/<(?:Input|Textarea|input|textarea)\b([\s\S]*?)\/>/g)]
          .map(([, props]) => props)
          .filter((props) => !/\btype="(?:checkbox|radio|hidden|file|range|color|submit|button)"/.test(props))
          .map((props) => /\bclassName="([^"]*)"/.exec(props)?.[1] ?? "");
        return classes
          .filter((cls) => /(?:^|\s)text-(?:xs|sm)(?:\s|$)/.test(cls))
          .filter((cls) => !/(?:^|\s)max-sm:text-base(?:\s|$)/.test(cls))
          .map((cls) => `${relative(ROOT, file)}: ${cls}`);
      });
    expect(offenders).toEqual([]);
  });

  it("gives a Card a phone padding of 12px and the old 24px from sm", () => {
    // The classes themselves, and when the primitive yields them to a caller,
    // are pinned by src/components/ui/__tests__/card.test.tsx.
    const card = readFileSync(join(ROOT, "src/components/ui/card.tsx"), "utf8");
    expect(card).toContain("py-3");
    expect(card).toContain("sm:py-6");
    expect(card).toContain('"px-3"');
    expect(card).toContain('"sm:px-6"');
  });

  it.each(["src/features/app/messages", "src/features/app/home", "src/app/(auth)/signup"])(
    "%s has no text sized in fixed pixels",
    (dir) => {
      const files = (at: string): string[] =>
        readdirSync(at).flatMap((name) => {
          const path = join(at, name);
          if (statSync(path).isDirectory()) return name === "__tests__" ? [] : files(path);
          return /\.tsx?$/.test(name) ? [path] : [];
        });

      const fixed = files(join(ROOT, dir)).flatMap((file) =>
        (readFileSync(file, "utf8").match(/text-\[\d+px\]/g) ?? []).map(
          (size) => `${relative(ROOT, file)}: ${size}`
        )
      );
      expect(fixed).toEqual([]);
    }
  );
});
