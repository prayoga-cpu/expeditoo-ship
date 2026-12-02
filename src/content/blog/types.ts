/**
 * A guide, as data (docs/specs/blog_guides_spec.md §2). French only. Text may
 * carry two inline marks: `**bold**` and `[label](/internal-path)` — nothing
 * else, so the renderer, the RSS feed and `llms-full.txt` read the same source.
 */
export type BlogCategory = "particuliers" | "encheres" | "transporteurs";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "callout"; title: string; text: string };

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface Article {
  slug: string;
  /** The page's h1 and its `<title>` (the site suffix is added by the layout). */
  title: string;
  /** The meta description: what the reader gets, in one or two sentences. */
  description: string;
  category: BlogCategory;
  /** ISO dates, `YYYY-MM-DD`. `updatedAt` moves only when the text changes. */
  publishedAt: string;
  updatedAt: string;
  /** The lead paragraph under the title. */
  lead: string;
  blocks: Block[];
  /** Two to four questions the article answers, printed and marked up. */
  faq: BlogFaq[];
  /** Slugs of other guides to read next. */
  related: string[];
  /** Where the closing call to action sends: `/create` prefilled with this title, if any. */
  ctaTitle?: string;
}

export const CATEGORY_LABELS: Record<BlogCategory, string> = {
  particuliers: "Conseils pour particuliers",
  encheres: "Salles des ventes",
  transporteurs: "Pour les transporteurs",
};
