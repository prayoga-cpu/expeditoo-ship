# Spec — guides (blog), feed and plain-text corpus (2.104.0)

Plan: `docs/plans/plan_blog_guides.md`. Parent: `seo_aeo_geo_spec.md` §7.
Trigger, 2026-12-02: « implement everything that help to maximize the SEO such as
blog, article, etc. ».
Code: `src/content/blog/`, `src/lib/blog.ts`, `src/features/marketing/ui/Blog*.tsx`,
`src/app/(marketing)/blog/`, `src/app/llms-full.txt/`.
Proof: `src/content/blog/__tests__/blog-content.test.ts`,
`src/lib/__tests__/blog.test.ts`, `src/features/marketing/__tests__/BlogPages.test.tsx`,
`testing/devices/blog.spec.ts`.

## 1. Why this, and what it must not become

A site with one page and a form has few things to rank for. Guides answer the
questions people type before they need a carrier (« comment emballer un
meuble », « faire transporter un piano »), and they are the text answer engines
quote. The cost of getting it wrong is real: thin or invented text is demoted
by search engines and repeated by assistants. So:

- **No price, no delay, no guarantee, no superlative.** The site promises
  neither; a guide that does is a false claim with a URL. A test fails on a
  figure in euros, « garanti », « le meilleur prix », « en 24 h », « 100 % ».
- **Only what the product does** (`seo_aeo_geo_spec.md` §4): publishing is free,
  payment at acceptance, carriers' identity / SIRET / transport insurance /
  vehicle checked, photos at pickup and delivery stamped with time and place,
  the requester chooses, EXPEDITOP is not the carrier. Claims were checked
  against the code, not memory: the trajet visibility switch **defaults to
  visible** for a new trajet (an earlier draft said private and was wrong).
- **Authorship is the organisation.** `BlogPosting.author` is the
  `Organization`; no invented writer, portrait or credential.
- **Legal statements are information with a source.** The damage guide gives the
  three-day protest rule as a general rule, in a callout saying it is not legal
  advice, with `service-public.fr`.

## 2. Content model

An article is data (`Article`, `src/content/blog/types.ts`): slug, title,
description, category, `publishedAt`, `updatedAt`, lead, blocks (`p`, `h2`, `h3`,
`ul`, `ol`, `callout`), two to four FAQ entries, related slugs, optional
`ctaTitle`. Text carries two inline marks — `**bold**` and `[label](/path)` — and
no HTML, so the page, the RSS feed and `llms-full.txt` read one source.
Adding a guide = one file under `articles/` + one line in `index.ts`.
`updatedAt` moves only when the text changes (it feeds `dateModified` and the
sitemap's `lastModified`). Fourteen guides in three categories: for
individuals (12), auction houses (1), carriers (1).

## 3. Surfaces

| URL | What |
|---|---|
| `/blog` | Index by category, newest first; `Blog` + `BreadcrumbList` JSON-LD; RSS `<link rel=alternate>` |
| `/blog/<slug>` | Contents (≥ 3 h2), body, **printed** FAQ, call to action to `/create` (prefilled title when set), 3 related guides. `BlogPosting` + `BreadcrumbList` + `FAQPage` (answers with links flattened). `generateStaticParams`, `dynamicParams = false`: unknown slug → 404 |
| `/blog/<slug>/og` | 1200×630 PNG drawn with `next/og`, named explicitly in `openGraph.images` (a page's own `openGraph` replaces the root's) |
| `/blog/feed.xml` | RSS 2.0, newest first, XML-escaped |
| `/llms-full.txt` | Every guide as Markdown with its source URL |
| `/llms.txt` | Gained a « Guides » section |
| sitemap | `/blog` in `PUBLIC_PAGES`; each guide with **its own** `updatedAt` |
| footer, route pages | « Guides » footer link; every route page points to three guides: measuring, comparing, and what makes the price (2.135.0) |

FAQPage is allowed here, unlike on route pages: the questions are written per
guide and printed on it. Boilerplate repeated across pages is what the policy
targets.

## 4. Test coverage required

- Content (each guide): clean slug; title 30–75 and description 110–160
  characters (2.135.0: longer ones were cut in search results); ≥ 380 words; sane dates (never future); known category; ≥ 3
  distinct h2 anchors, none named `faq`/`related`; 2–4 questions ending `?`;
  every related slug and internal link resolves (page on disk or guide);
  external links https only; no forbidden claim; no template residue. Across
  guides: unique slug / title / description; every guide linked from another.
- Helpers: inline marks (HTML stays text), heading ids, contents, word count,
  related selection, CTA href, Markdown without marks, XML escaping, feed order.
- Render: one h1, contents anchors exist, FAQ printed, CTA to `/create`,
  external links `noopener`, no raw marks.
- Sitemap / feeds: guides listed after the static pages and dated by themselves;
  `llms.txt` lists them; `llms-full.txt` and RSS well-formed.
- Browser, five devices: index lists ≥ 8 and declares its feed; article has one
  h1, contents, FAQ; head has canonical, `og:type=article`, a PNG share image,
  BlogPosting / FAQ / Breadcrumb; every internal link answers; unknown guide
  404; no sideways scroll.

## 4b. Guides added in 2.135.0

Chosen for the question typed just before a carrier is needed: what the
transport of one piece of furniture costs, a second-hand purchase far away, a
sofa, a fridge or washing machine. The price guide explains the **factors** and
gives no amount: the no-price rule of §1 stands. Waiting times before plugging a
fridge back in differ between makers, so the guide quotes Haier and Liebherr
with links and puts the appliance's own manual first. The sentence on naming a
contact at each address was checked against the request form
(`contactName`, `contactPhone`).

## 4c. Guides added in 2.136.0

Mattress, wardrobe, motorbike or scooter, mirror or painting: single objects
people ask Google how to move. They give method, and send the reader to the
maker's notice where models differ.

## 4d. Guides added in 2.137.0

Van sizes, van with a driver, parking permit, checklist, safe, billiard table,
aquarium, bicycle, pallet, wine cabinet, plants. A figure is printed only with
the page it comes from. The permit guide names four cities, with the date read,
and tells everyone else to ask their town hall. The van-with-a-driver guide
lists what a carrier must hold and never says that EXPEDITOP verified it.

## 5. Not done, on purpose

- **No invented authors, ratings or testimonials.**
- **English guides**: the audience searches in French; `hreflang` would be a
  promise of a second corpus that does not exist.
- **Length**: guides run 500–800 words. They answer one question each; padding
  them to look long is the thing search engines penalise. Real growth is more
  guides and updates driven by what people search (Search Console, once
  verified), not longer ones.
