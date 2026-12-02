# Plan — route pages for frequent corridors (2.103.0)

Request, 2026-12-02: « build the route pages for frequent corridors ». Source:
`docs/specs/seo_aeo_geo_spec.md` §7 item 1 (the highest long-tail value in the
engagement list). Spec: `docs/specs/corridor_pages_spec.md`.

## Steps

1. **Pure rules** — `src/lib/corridors.ts`: city normalisation, slug, thresholds,
   aggregation of published requests into corridors, median. No I/O, so every
   rule is a unit test.
2. **Reads** — `src/server/dal/corridors.dal.ts`: the last twelve months of
   published *direct* requests (eleven columns, no address, no contact, no
   user id leaves the service) and the discoverable, active trajets of approved
   carriers (coordinates and radius only).
3. **Service** — `src/server/services/corridors.service.ts`: `list()` (every
   corridor that clears the bar, for the hub and the sitemap) and
   `getBySlug(slug)`; the carrier count reuses `corridorPath` / `isOnPath`.
4. **DTO** — `src/server/dto/corridors.dto.ts`: the public shape, parsed on the
   way out so a new column cannot leak by accident.
5. **Pages** — `/transport` (hub) and `/transport/[corridor]` in the marketing
   group; ISR (`revalidate = 3600`); a corridor under the bar is a **404**, not a
   thin page.
6. **Discovery** — `sitemap.ts` lists qualifying corridors; `/transport` joins
   `PUBLIC_PAGES`; the footer links the hub; JSON-LD `BreadcrumbList` +
   `Service`.
7. **Tests** — unit (rules, service privacy projection, sitemap), device spec
   (`testing/devices/corridors.spec.ts`), then the release records.

## Files

New: `src/lib/corridors.ts`, `src/server/{dal,dto,services}/corridors.*`,
`src/features/marketing/corridor-copy.ts`, `src/features/marketing/ui/CorridorPage.tsx`,
`src/app/(marketing)/transport/{page.tsx,[corridor]/page.tsx}`, tests, spec.
Changed: `src/app/sitemap.ts`, `src/lib/seo/site.ts`, `LandingFooter`, changelogs,
`STATUS.md`, version files.

## Dependencies / risks

- No migration: everything is derived from `listings` and `carrier_routes`.
- **Doorway-page risk** (Google's spam policy on near-duplicate location pages):
  answered by the thresholds in the spec §3 — a page exists only where there is
  real, distinct demand, and it states numbers nobody else has.
- **Privacy**: aggregates and the `public` projection only; `listing_privacy_spec.md`
  stays the boundary.
