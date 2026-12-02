# Spec — route pages for frequent corridors (2.103.0)

Plan: `docs/plans/plan_corridor_pages.md`. Parent: `seo_aeo_geo_spec.md` §7.1.
Code: `src/lib/corridors.ts`, `src/server/services/corridors.service.ts`,
`src/app/(marketing)/transport/`. Proof: `testing/devices/corridors.spec.ts` (35/35 on Galaxy S24, 320 px phone,
iPhone 15, iPad Pro 11, desktop Chrome). Found only by running it on a real
database: the first DAL passed a `Date` inside a raw `sql` template
(CLAUDE.md gotcha 23) — the mocked service tests could not see it, and the hub's
`.catch` hid it as « no corridors ».

## 1. What a page is

`/transport/lyon-vers-nantes`: what people actually ask to move from Lyon to
Nantes on EXPEDITOP, in numbers, with the way to post one. A corridor is
**directional** (Lyon → Nantes and Nantes → Lyon are two pages; each links the
other when both exist). `/transport` is the hub: every corridor that qualifies,
grouped by departure town.

A page says only what the data says:

| Block | Source | Shown when |
|---|---|---|
| Requests in the last 12 months | published direct requests on the corridor | always (it is the threshold) |
| Open right now | same, `status = open`, not past `expires_at` | always (0 is shown as 0) |
| Typical budget (median, min–max) | `budget_cents` of those requests | at least 5 requests |
| Carriers who declared this trajet | active, discoverable trajets of approved carriers whose path covers both endpoints | at least 1 |
| Latest open requests (up to 3) | the `public` projection (`recentRequestSchema`): title, towns, window, weight | at least 1 open |
| How it works, and the post button | static | always |

Nothing is written that the numbers do not support: no « le moins cher », no
delay or price promise, no review markup (`seo_aeo_geo_spec.md` §4).

## 2. Identity of a corridor

`cityKey(city)`: lower-case, accents removed, every non-alphanumeric run a space,
`st`/`ste` → `saint`/`sainte`, arrondissement and postal tokens (`3e`, `15`,
`69003`, `cedex`) dropped, spaces collapsed. « Lyon 3ème », « LYON » and
« Lyon (69003) » are one town. The country joins the key (`FR` default). Slug:
`<from>-vers-<to>`, each part the key with spaces as `-`, and `-<cc>` appended
for a country other than FR. **The slug is never parsed**: `getBySlug` compares
it with the computed slug of every corridor, so a town called « Vers-Pont-du-Gard »
cannot be misread. Display name: the most frequent raw spelling, title-cased when
it was typed all in one case.

## 3. When a page exists (the bar)

All of, over the **last 12 months**, counting **published direct** requests
(`status` in open, awarded, in_progress, completed, expired; never draft,
scheduled or cancelled; never `origin = expedion`, whose owner is one system
account):

- **at least 3 requests**, and
- **from at least 2 different requesters** (one person's spam cannot mint a page;
  the requester id is read to count and is never returned).

Under the bar the URL answers **404** and is absent from the sitemap and the hub.
A page that falls under the bar later disappears at the next revalidation — the
same behaviour as a request that expires. Not a `noindex` page: a thin page that
exists is the thing to avoid.

## 4. Privacy

Cities and countries only (already public on the landing's recent requests); no
street, postal code, coordinate, requester, carrier id or name, reference or
vehicle. Carriers are a **count**. Budgets are aggregates over ≥ 5. The latest
requests go through `toListingView(…, "public")` and `recentRequestSchema`, like
the landing. The service parses its output through `corridorSchema`, which has no
field for any of the above, so a new column cannot slip in.

## 5. Delivery

- Cache: **not ISR.** Every route in this app renders on demand (the root layout
  reads the request), so `export const revalidate` caches nothing — the first build
  showed every route as dynamic. The pages and the sitemap read through
  `publicCorridors` (`corridors.service.ts`): one `unstable_cache` hour for the
  list and one per corridor. A slug not on the cached list answers `null`
  without a read, so invented addresses cost nothing. A read failure yields the
  empty hub / the static sitemap pages, never an error page.
- Metadata per page: title « Transport {A} → {B} : demandes et transporteurs »,
  a description built from the real counts, its own canonical, `OG_BASE` spread
  (`seo_aeo_geo_spec.md` §3).
- JSON-LD: `BreadcrumbList` (Accueil › Trajets › A → B) and a `Service` with
  `areaServed` the two towns. No `FAQPage` here: boilerplate answers repeated on
  hundreds of pages are what the policy targets.
- French only. The page is for French search; the catalogues are not extended.
- `robots.txt` already allows `/transport`; it is not in `PRIVATE_PATHS`.
- The post button goes to `/create?from=<A>&to=<B>` (the landing card's contract;
  a signed-out visitor is sent through sign-in and back, `landing_2026_11_spec.md` §5).

## 6. Test coverage required

- Unit: normalisation (accents, case, arrondissements, `St`), slug and the
  `vers` ambiguity, each threshold at its edge (2 requests / 3 requests; 1 / 2
  requesters; 4 / 5 for the median), direction matters, expedion and draft rows
  ignored, display-name choice.
- Service: output has no id, reference, coordinate, postal code or requester;
  a corridor under the bar is `null`; the carrier count uses the corridor path.
- Sitemap lists qualifying corridors and the hub, and survives a failing read.
- Browser, every device: hub lists the seeded corridor, its page shows the
  numbers and one `h1`, canonical and JSON-LD are present, an unknown corridor
  is 404, no sideways scroll.
