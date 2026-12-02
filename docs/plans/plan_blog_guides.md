# Plan — guides (blog) for search, answer engines and assistants (2.104.0)

Request, 2026-12-02: « implement everything that help to maximize the SEO such
as blog, article, etc. ». Source: `docs/specs/seo_aeo_geo_spec.md` §7. Spec:
`docs/specs/blog_guides_spec.md`.

## Steps

1. **Content model** — `src/content/blog/`: typed articles as data (blocks, FAQ,
   related), no CMS and no MDX dependency; a registry that sorts and validates.
2. **Pure helpers** — `src/lib/blog.ts`: inline markup (`[label](/path)`,
   `**bold**`), slug for headings, word count, reading time, contents list,
   related picks, Markdown export, RSS, JSON-LD builders.
3. **Pages** — `/blog` (index, by category), `/blog/[slug]` (article: contents,
   body, visible FAQ, call to action, related guides), `/blog/[slug]/og` (share
   image), `/blog/feed.xml` (RSS), `/llms-full.txt` (the guides as plain text).
4. **Discovery** — sitemap (per-article `lastModified` = its own `updatedAt`),
   `PUBLIC_PAGES`, footer, `llms.txt`, links from route pages to guides.
5. **Ten guides**, written for the person who has to move something, in French,
   claiming only what the product does (`seo_aeo_geo_spec.md` §4).
6. **Tests** — content integrity (lengths, unique slugs, every link resolves,
   no superlative claims, FAQ present), helpers, render, sitemap, device spec;
   then the release records.

## Risks

- Thin or invented content is worse than none: every article is checked for
  word count and for forbidden claims, and states no price, delay or guarantee.
- Legal statements (damage on delivery) are given as general information with a
  pointer to the official source, never as advice.
