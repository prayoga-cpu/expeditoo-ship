import { describe, expect, it } from "vitest";
import type { Article } from "@/content/blog/types";
import {
  contents,
  ctaHref,
  escapeXml,
  headingId,
  internalLinks,
  parseInline,
  plain,
  readingMinutes,
  relatedArticles,
  rssFeed,
  sortArticles,
  toMarkdown,
  wordCount,
} from "../blog";

const make = (over: Partial<Article> = {}): Article => ({
  slug: "a",
  title: "Titre & <test>",
  description: "d",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead: "Une **introduction** avec [un lien](/blog/b).",
  blocks: [
    { type: "h2", text: "Étape n° 1 : préparer l'objet" },
    { type: "p", text: "Texte simple." },
    { type: "ul", items: ["un", "deux **gras**"] },
    { type: "callout", title: "Note", text: "Voir [ici](https://www.service-public.fr)." },
  ],
  faq: [{ question: "Pourquoi ?", answer: "Parce que [oui](/create)." }],
  related: ["b"],
  ...over,
});

describe("inline marks", () => {
  it("reads bold and links, and leaves everything else as text", () => {
    expect(parseInline("a **b** [c](/d) e")).toEqual([
      { kind: "text", text: "a " },
      { kind: "bold", text: "b" },
      { kind: "text", text: " " },
      { kind: "link", text: "c", href: "/d" },
      { kind: "text", text: " e" },
    ]);
    // HTML is text, never markup.
    expect(parseInline("<b>x</b>")).toEqual([{ kind: "text", text: "<b>x</b>" }]);
  });

  it("strips the marks for plain text", () => {
    expect(plain("a **b** [c](/d)")).toBe("a b c");
  });
});

describe("reading", () => {
  it("makes an anchor from a heading, accents and punctuation out", () => {
    expect(headingId("Étape n° 1 : préparer l'objet")).toBe("etape-n-1-preparer-l-objet");
  });

  it("lists the h2 headings as the contents", () => {
    expect(contents(make())).toEqual([{ id: "etape-n-1-preparer-l-objet", text: "Étape n° 1 : préparer l'objet" }]);
  });

  it("counts words without the marks, and never reads under a minute", () => {
    expect(wordCount(make())).toBeGreaterThan(10);
    expect(readingMinutes(make())).toBe(1);
  });

  it("collects the internal links of lead, blocks and answers", () => {
    expect(internalLinks(make())).toEqual(["/blog/b", "https://www.service-public.fr", "/create"]);
  });
});

describe("collections", () => {
  const a = make({ slug: "a", publishedAt: "2026-01-01" });
  const b = make({ slug: "b", publishedAt: "2026-03-01" });
  const c = make({ slug: "c", publishedAt: "2026-02-01", related: [] });

  it("sorts newest first, the slug settling a tie", () => {
    expect(sortArticles([a, b, c]).map((x) => x.slug)).toEqual(["b", "c", "a"]);
    expect(sortArticles([make({ slug: "z" }), make({ slug: "y" })]).map((x) => x.slug)).toEqual(["y", "z"]);
  });

  it("puts declared related guides first, fills with the newest, never itself", () => {
    expect(relatedArticles(a, [a, b, c], 3).map((x) => x.slug)).toEqual(["b", "c"]);
    expect(relatedArticles(make({ slug: "x", related: ["ghost"] }), [a, b], 3).map((x) => x.slug)).toEqual(["b", "a"]);
  });

  it("sends the call to action to /create, prefilled when the guide suggests a title", () => {
    expect(ctaHref(make())).toBe("/create");
    expect(ctaHref(make({ ctaTitle: "Piano à transporter" }))).toBe("/create?title=Piano+%C3%A0+transporter");
  });
});

describe("outputs", () => {
  it("exports Markdown without inline marks", () => {
    const md = toMarkdown(make());
    expect(md.startsWith("# Titre & <test>")).toBe(true);
    expect(md).toContain("## Étape n° 1 : préparer l'objet");
    expect(md).toContain("- deux gras");
    expect(md).toContain("> **Note** Voir ici.");
    expect(md).not.toMatch(/\]\(/); // links are flattened to their label
  });

  it("escapes XML, and writes the feed newest first with a self link", () => {
    expect(escapeXml(`a & b < c > "d" 'e'`)).toBe("a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;");
    const xml = rssFeed([make({ slug: "old", publishedAt: "2026-01-01" }), make({ slug: "new", publishedAt: "2026-05-01" })], {
      title: "T",
      description: "D",
      url: (p) => `https://x.test${p}`,
    });
    expect(xml.indexOf("/blog/new")).toBeLessThan(xml.indexOf("/blog/old"));
    expect(xml).toContain("Titre &amp; &lt;test&gt;");
    expect(xml).toContain('href="https://x.test/blog/feed.xml"');
    expect(xml).toContain("<pubDate>Fri, 01 May 2026 08:00:00 GMT</pubDate>");
  });
});
