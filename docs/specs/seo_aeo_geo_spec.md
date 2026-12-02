# Spec — favicon, SEO, AEO, GEO and engagement (2.102.0)

Trigger: the owner, 2026-12-02 — « I see on google that this website doesn't
have the favicon, pls fix it and improve the SEO, AEO, GEO, and any engagement
strategies ». Code: `src/lib/seo/`, `src/app/{robots,sitemap,opengraph-image,twitter-image}`,
`src/app/llms.txt/`, `src/components/seo/JsonLd.tsx`, `src/features/marketing/`.
Browser proof: `testing/devices/seo.spec.ts` (`pnpm test:devices seo`).

Terms: **SEO** = being listed by Google/Bing; **AEO** = being quoted by answer
boxes and assistants (a direct answer, structured as Q&A); **GEO** = being
cited by generative engines (a clear definition, crawlable, `llms.txt`).

## 1. Why Google showed no favicon

Findings, not guesses:

- `public/favicon.ico` weighed 416 KB (seven entries, two at 256 px) and the
  root layout declared no `icons`, so nothing told a crawler which file to use.
- Google's favicon rule: a square image whose side is a **multiple of 48 px**,
  at a stable URL, linked from the home page, crawlable (not blocked by
  `robots.txt`), and not changed too often.

Fix: a 1.9 KB `.ico` (16/32/48), PNGs at 48/96/144/192 and an SVG generated from
`public/logo.svg`, all declared in `metadata.icons` (`src/app/layout.tsx`).
Pixels were not redrawn; only re-exported.

**Not instant.** Google refreshes a favicon on its own crawl schedule
(days to weeks). The owner can speed it up: Search Console → URL inspection →
`https://www.expeditop.fr/` → « Request indexing ». `dev.expeditop.fr` is
`noindex` on purpose and will never show one.

## 2. Crawling

- `robots.txt` (`src/app/robots.ts`): **production** allows `/`, disallows
  `PRIVATE_PATHS`, names the AI crawlers in `AI_CRAWLERS` (allowed — being cited
  is the goal), lists the sitemap and host. **Any other environment** answers
  `Disallow: /` with no sitemap, agreeing with the `X-Robots-Tag: noindex`
  header in `next.config.mjs`. The two must never disagree
  (`seo.spec.ts` checks it).
- `sitemap.xml` (`src/app/sitemap.ts`): `PUBLIC_PAGES` only. `lastModified` is a
  fixed release date, not `new Date()`, because a sitemap that always says
  « changed today » teaches crawlers to ignore it. Bump `RELEASE_DATE` when a
  public page's content changes.
- Account screens (`/signin`, `(auth)`) carry `robots: { index: false }`.

### 2.1 Every sitemap page is its own page (2.106.0)

A page in `PUBLIC_PAGES` must have its **own title** and its **own canonical**.
A client-component page cannot export `metadata`, so it gets a `layout.tsx`
beside it that does (`/help`, `/auction-houses`, `/verification`). `/help` had
none and served the home page's title with no canonical while being linked from
every page. A public page that is linked from the site and may be indexed
belongs in `PUBLIC_PAGES` — that is what puts it in the sitemap and, by test, in
`llms.txt`. `/help` also prints `FAQPage` markup from the catalogue keys its
accordion renders.

## 3. Metadata

- `metadataBase` is `appUrl()` — one owner of the origin
  (`domain_expeditop_fr_spec.md`).
- **Gotcha:** a page's own `openGraph` *replaces* the root's object (the merge is
  one key deep), and the `opengraph-image` file convention attaches to the
  segment that owns it. So every page that sets `openGraph` spreads `OG_BASE`
  (`type`, `siteName`, `locale`, `alternateLocale`, **`images`**) from
  `src/lib/seo/site.ts`. The home page lost `og:image` until the image was named
  there; `seo.spec.ts` now fails on it.
- **Canonicals are per page**, never in the root: a root canonical would be
  inherited by every page and tell Google they are all the home page.
- Share image: `next/og`, 1200×630, brand colours, the tagline.

## 4. Structured data and answers (AEO)

JSON-LD, escaped by `serializeLd` (`<` → `<`):

| Type | Where | Source of truth |
|---|---|---|
| `Organization`, `WebSite` | home | `site.ts` |
| `Service` | home | `SITE_DEFINITION` |
| `FAQPage` | home | the **visible** FAQ (`faq-items.ts` + catalogue), via `LandingStructuredData` |

Rule: structured data states only what the page says. The FAQ answers in JSON-LD
are the catalogue strings the visitor reads; the E2E test asserts the count equals
the `#faq h3` count. A claim added to JSON-LD and not to the page is the kind of
overselling the repo's notes warn about (STATUS, « Marketing copy oversells »).
No `AggregateRating`/`Review` markup: there are no collected reviews, and
fabricated ones are grounds for a manual action.

`LandingStructuredData` is a **client** component on purpose: making the page
async for `getTranslations` broke every landing test (RTL cannot render async
server components). It still renders on the server, so crawlers see it.

## 5. GEO

`/llms.txt` (`src/app/llms.txt/route.ts`, static): the definition, what the
service does and does not do, the public pages, the contact, French first with an
English line. It makes no price, speed or guarantee claim — models repeat them.

## 6. Owner to-dos (code cannot do these)

1. **Google Search Console**: add the property, paste the HTML-tag token into
   Vercel Production as `GOOGLE_SITE_VERIFICATION` (rendered by the root
   `metadata.verification`; absent → no tag), verify, submit
   `https://www.expeditop.fr/sitemap.xml`, request indexing of `/`.
2. **Bing Webmaster Tools**: same, `BING_SITE_VERIFICATION` (also feeds
   Copilot/ChatGPT search).
3. **Google Business Profile** — only if the company has a postal address it is
   willing to publish; the legal identifiers are still
   `TODO(EXPEDITOO-LEGAL)`.
4. **Backlinks** (the biggest ranking factor this repo cannot write): the
   Expedion app, the client's own channels, partner auction houses, a
   mention from `prionation`'s portfolio.

## 7. Engagement — what is built and what is proposed

Built (2.102.0): a share preview (title, description, image) that renders on
WhatsApp, LinkedIn, iMessage, X; one canonical per page; a FAQ that Google can
show as answers.

Built (2.104.0): **ten guides** at `/blog` with RSS, a share image per guide, `llms-full.txt` and per-guide sitemap dates (`blog_guides_spec.md`).

Built (2.103.0): **route pages** (`corridor_pages_spec.md`, §7.1) and the **share
button** on `/create/success/[id]` (§7.2: Web Share API, WhatsApp fallback; text
carries the title and the two towns only, the link opens the request, which still
answers by audience).

Proposed, in order of value for the effort — **not built, each needs the owner's
yes** (items 1 and 2 below are done and kept for the record):

1. **Route pages from real demand** (« Transport Lille → Marseille »): the
   public `recent-requests` projection already exists; a page per frequent
   corridor, with the number of carriers who declared that trajet (opt-in,
   `is_discoverable`) and no street data. Highest long-tail SEO value, and
   `listing_privacy_spec.md` rules apply.
2. **Share a request**: after publishing (`/create/success/[id]`), a share button
   (Web Share API, WhatsApp fallback) with a link to the public view — more
   carriers see it, which is what the board needs.
3. **Reviews, collected for real**: the two-way review exists; surface the
   average for a carrier on the public listing only with consent, then add
   `AggregateRating` markup for that carrier.
4. **Re-engagement mail**: a request with no offer after 24 h → an email to the
   requester proposing to raise the budget or widen the dates (`mail` service,
   `assertSent`).
5. **Cookieless measurement** (Plausible/Umami or Vercel Web Analytics) to see
   which pages convert; the legal pages need a line (STATUS 2.98.0 says they are
   stale in substance already).
6. **Referral**: a link that credits the first transport of both parties —
   needs a pricing decision (`ROADMAP.md` §10) before any code.

## 8. Test coverage

- Unit, `src/lib/seo/__tests__/seo.test.ts`: sitemap lists `PUBLIC_PAGES` only;
  robots production vs non-production; no private path in the sitemap; JSON-LD
  escapes `<`; the FAQ markup matches `FAQ_ITEMS`; `llms.txt` makes no
  superlative claim.
- Browser, `testing/devices/seo.spec.ts`, on every device project: favicon links
  and sizes, `.ico` under 20 KB; title/description/canonical/`og:*`/`twitter:*`;
  `og:image` fetches as a PNG; JSON-LD types; one `h1`; no sideways scroll;
  robots agrees with `X-Robots-Tag`; sitemap, `llms.txt`; `/signin` noindex;
  `/terms` canonical is its own.
- Browser, same file: **every URL the sitemap lists** has a canonical ending in
  its own path and a title different from the home page's (§2.1).
- Unit, `src/app/(app)/__tests__/help-contacts.test.tsx`: the help page's
  `FAQPage` markup names exactly the questions it prints, in order.
- Not testable here: the production branch of `robots.ts` in a real build (a
  local build is non-production). Check once after launch:
  `curl https://www.expeditop.fr/robots.txt` must show `Allow: /` and a sitemap.
