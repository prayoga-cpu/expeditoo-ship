import type { Article, Block } from "@/content/blog/types";

/**
 * Pure helpers for the guides (docs/specs/blog_guides_spec.md). No React, no
 * I/O: the page, the RSS feed, `llms-full.txt` and the tests all read through
 * these, so they cannot disagree about what an article says.
 */

// ========================================
// Inline marks
// ========================================

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "link"; text: string; href: string };

const MARK = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** `**bold**` and `[label](/path)`; anything else is text, never HTML. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(MARK)) {
    if (match.index > last) out.push({ kind: "text", text: text.slice(last, match.index) });
    if (match[1] !== undefined) out.push({ kind: "bold", text: match[1] });
    else out.push({ kind: "link", text: match[2], href: match[3] });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** The text with the marks removed (RSS, word count, plain text). */
export const plain = (text: string) =>
  parseInline(text)
    .map((part) => part.text)
    .join("");

// ========================================
// Reading
// ========================================

/** An id for a heading: accents and punctuation out, hyphens in. */
export function headingId(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function blockTexts(block: Block): string[] {
  switch (block.type) {
    case "ul":
    case "ol":
      return block.items;
    case "callout":
      return [block.title, block.text];
    default:
      return [block.text];
  }
}

export function articleText(article: Article): string {
  return [
    article.lead,
    ...article.blocks.flatMap(blockTexts),
    ...article.faq.flatMap((f) => [f.question, f.answer]),
  ]
    .map(plain)
    .join("\n");
}

export const wordCount = (article: Article) => articleText(article).split(/\s+/).filter(Boolean).length;

/** Minutes at 200 words a minute, never under one. */
export const readingMinutes = (article: Article) => Math.max(1, Math.round(wordCount(article) / 200));

/** The h2 headings, for the contents list. */
export const contents = (article: Article) =>
  article.blocks
    .filter((b): b is Extract<Block, { type: "h2" }> => b.type === "h2")
    .map((b) => ({ id: headingId(b.text), text: b.text }));

// ========================================
// Collections
// ========================================

/** Newest first; the slug settles a tie so the order is stable. */
export function sortArticles(articles: readonly Article[]): Article[] {
  return [...articles].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug)
  );
}

/** The declared related guides that exist, then the newest others, up to `n`. */
export function relatedArticles(article: Article, all: readonly Article[], n = 3): Article[] {
  const bySlug = new Map(all.map((a) => [a.slug, a]));
  const picked = article.related.map((s) => bySlug.get(s)).filter((a): a is Article => Boolean(a));
  const filler = sortArticles(all).filter((a) => a.slug !== article.slug && !picked.includes(a));
  return [...picked, ...filler].slice(0, n);
}

export const articlePath = (slug: string) => `/blog/${slug}`;

/** `/create?title=…` when the article suggests a title for the request. */
export const ctaHref = (article: Article) =>
  article.ctaTitle ? `/create?${new URLSearchParams({ title: article.ctaTitle }).toString()}` : "/create";

/** Every internal link an article carries, to check that each one resolves. */
export function internalLinks(article: Article): string[] {
  const texts = [article.lead, ...article.blocks.flatMap(blockTexts), ...article.faq.map((f) => f.answer)];
  return texts.flatMap((t) =>
    parseInline(t).flatMap((p) => (p.kind === "link" ? [p.href] : []))
  );
}

// ========================================
// Plain-text and feed outputs
// ========================================

/** The article as Markdown, for `llms-full.txt`. */
export function toMarkdown(article: Article): string {
  const body = article.blocks.map((block) => {
    switch (block.type) {
      case "h2":
        return `## ${block.text}`;
      case "h3":
        return `### ${block.text}`;
      case "ul":
        return block.items.map((i) => `- ${plain(i)}`).join("\n");
      case "ol":
        return block.items.map((i, n) => `${n + 1}. ${plain(i)}`).join("\n");
      case "callout":
        return `> **${block.title}** ${plain(block.text)}`;
      default:
        return plain(block.text);
    }
  });
  const faq = article.faq.map((f) => `**${f.question}**\n${plain(f.answer)}`);
  return [`# ${article.title}`, plain(article.lead), ...body, "## Questions fréquentes", ...faq].join("\n\n");
}

export const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const rfc822 = (isoDay: string) => new Date(`${isoDay}T08:00:00Z`).toUTCString();

export function rssFeed(
  articles: readonly Article[],
  site: { title: string; description: string; url: (path: string) => string }
): string {
  const items = sortArticles(articles).map((a) => {
    const link = site.url(articlePath(a.slug));
    return `<item><title>${escapeXml(a.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><pubDate>${rfc822(a.publishedAt)}</pubDate><description>${escapeXml(a.description)}</description></item>`;
  });
  const newest = sortArticles(articles)[0];
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escapeXml(site.title)}</title><link>${escapeXml(site.url("/blog"))}</link><description>${escapeXml(site.description)}</description><language>fr-FR</language>${newest ? `<lastBuildDate>${rfc822(newest.updatedAt)}</lastBuildDate>` : ""}<atom:link href="${escapeXml(site.url("/blog/feed.xml"))}" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>`;
}
