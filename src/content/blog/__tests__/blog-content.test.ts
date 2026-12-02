import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARTICLES } from "..";
import { articlePath, articleText, headingId, internalLinks, wordCount } from "@/lib/blog";
import { CATEGORY_LABELS } from "../types";

/**
 * The guides are what search engines and assistants will quote, so they are
 * held to the same rules as the rest of the site's copy
 * (docs/specs/blog_guides_spec.md §4, seo_aeo_geo_spec.md §4): real length, no
 * duplicates, every link resolves, and nothing the product does not do.
 */

const APP = join(process.cwd(), "src/app");
const PAGE_GROUPS = ["(marketing)", "(app)/(main)", ""];
const pageExists = (path: string) =>
  PAGE_GROUPS.some((g) => existsSync(join(APP, g, path.replace(/^\//, ""), "page.tsx"))) || path === "/";

describe("blog content", () => {
  it("has guides, with unique slugs and titles", () => {
    expect(ARTICLES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.title)).size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.description)).size).toBe(ARTICLES.length);
  });

  describe.each(ARTICLES.map((a) => [a.slug, a] as const))("%s", (_slug, a) => {
    it("has a slug that is a clean address", () => {
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("has a title and a description that fit a search result", () => {
      expect(a.title.length).toBeGreaterThanOrEqual(30);
      expect(a.title.length).toBeLessThanOrEqual(75);
      expect(a.description.length).toBeGreaterThanOrEqual(110);
      expect(a.description.length).toBeLessThanOrEqual(200);
    });

    it("is substantial, not thin", () => {
      expect(wordCount(a)).toBeGreaterThanOrEqual(380);
    });

    it("is dated sensibly: published once, never modified before, never in the future", () => {
      expect(a.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updatedAt >= a.publishedAt).toBe(true);
      expect(new Date(`${a.updatedAt}T00:00:00Z`).getTime()).toBeLessThanOrEqual(Date.now() + 86_400_000);
    });

    it("belongs to a known category", () => {
      expect(Object.keys(CATEGORY_LABELS)).toContain(a.category);
    });

    it("has several sections with distinct anchors", () => {
      const ids = a.blocks.filter((b) => b.type === "h2").map((b) => headingId((b as { text: string }).text));
      expect(ids.length).toBeGreaterThanOrEqual(3);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain("faq");
      expect(ids).not.toContain("related");
    });

    it("answers two to four questions of its own", () => {
      expect(a.faq.length).toBeGreaterThanOrEqual(2);
      expect(a.faq.length).toBeLessThanOrEqual(4);
      for (const f of a.faq) expect(f.question.endsWith("?")).toBe(true);
    });

    it("points to guides and pages that exist", () => {
      const slugs = new Set(ARTICLES.map((x) => x.slug));
      for (const related of a.related) expect(slugs.has(related), related).toBe(true);
      expect(a.related).not.toContain(a.slug);
      for (const href of internalLinks(a)) {
        if (!href.startsWith("/")) continue;
        if (href.startsWith("/blog/")) expect(slugs.has(href.slice(6)), href).toBe(true);
        else expect(pageExists(href.split(/[?#]/)[0]), href).toBe(true);
      }
    });

    it("links out only over https", () => {
      for (const href of internalLinks(a)) expect(href.startsWith("/") || href.startsWith("https://"), href).toBe(true);
    });

    it("claims nothing the site does not do: no price, delay, guarantee or superlative", () => {
      const text = articleText(a);
      expect(text).not.toMatch(/moins cher du march|le meilleur prix|\bgaranti(s)?\b|(prix|livraison|délai|remboursement|résultat) garantie?s?|100 ?%|sans risque|gratuitement partout/i);
      expect(text).not.toMatch(/\b\d+\s?(€|euros)/i);
      expect(text).not.toMatch(/en \d+ ?h\b|sous 24 ?h|en moins de/i);
    });

    it("leaves no marker or template residue", () => {
      expect(articleText(a)).not.toMatch(/TODO|lorem|XXX|\{\{|undefined/i);
    });
  });

  it("links every guide from at least one other guide", () => {
    for (const a of ARTICLES) {
      const linked = ARTICLES.some((b) => b.slug !== a.slug && (b.related.includes(a.slug) || internalLinks(b).includes(articlePath(a.slug))));
      expect(linked, a.slug).toBe(true);
    }
  });
});
