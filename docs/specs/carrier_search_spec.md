# Specification: Trouver un transporteur (recherche libre)

**Related:** `docs/specs/carriers_on_route_spec.md` (the job's own tab, whose rules this keeps),
`docs/specs/carrier_trips_spec.md`, `docs/specs/thread_offer_spec.md`
**Date:** 2026-12-14 · **Release:** 2.127.0 · **Client rows:** V21 (13 Dec), decided by the owner
the same day: « signed-in only, opted-in trips only ».

---

## 1. Overview

The client asked that a person be able to look for a carrier without having posted a
request: « Je cherche un transporteur de A à B, tel jour ». Until now a requester reached the
carriers whose trajet covers a job only from that job's page.

`/carriers` is a search by two towns and an optional day. It is **the job tab's question with a
virtual job**: the same prefilter (`carrierRoutesDal.findMatchCandidates`), the same predicate
(`matchRoute`), the same ranking (`rank`), the same projection (`carrierMatchSchema`) and the
same authorisation for contact (the search is re-run). It adds a way to ask. It adds no field to
learn and no carrier to reach that the job tab could not already reach for an equivalent job.

It is a discovery surface and nothing else: no offer, no price, no payment, no status.

## 2. Rules that do not move

1. **Signed-in only.** `GET /api/carriers/search` and `POST …/contact` answer 401 without a
   session. The page is in the proxy's `protectedRoutes`.
2. **Opted-in trips only.** Candidates come from `findMatchCandidates`, which is gated on
   `carrier_routes.is_discoverable` and on an approved, un-banned carrier. The default for a
   new trajet is on, and every older trajet was backfilled **off** (`carriers_on_route_spec.md`
   §4); nothing here changes that.
3. **Nine public fields, pinned by a test.** The answer is `carrierMatchSchema`: id of the
   match, name, avatar, rating, review count, legal form, the trajet's two **cities**, next runs,
   detour. Never an address, postal code, coordinate, vehicle, SIRET or user id.
4. **Contact is authorised by re-running the search.** `POST /api/carriers/search/contact` takes
   `{from, to, date?, matchId}`; a `matchId` the search does not return is `MATCH_NOT_FOUND`
   (404). The endpoint therefore cannot be walked as a directory: to reach a carrier you must
   ask for a trip they really make.
5. **The searcher is never their own result** (a carrier who is also a requester).
6. **Rate limits:** 60 searches and 20 first messages per account per hour.

## 3. Behaviour

| Input | Meaning |
|---|---|
| `from`, `to` | Town names, 2–120 characters. Looked up with `locate(null, null, town, country)` (the geocoder the request form uses); country defaults to `FR`, `fromCountry` / `toCountry` (two letters) override. A town that cannot be found is `FROM_NOT_FOUND` / `TO_NOT_FOUND` (422). |
| `date` | `YYYY-MM-DD`, today or later (`DATE_IN_PAST`, 422). Means 06:00–22:00 that day, the window « N'importe quand » uses. Omitted: now to thirty days ahead. |

The virtual job has weight 0 and no dimensions, so capacity never hides a driver: a search names
no load. Results are one card per carrier, nearest trajet first, capped at `MAX_MATCHES` (30),
with `total` the number of carriers before the cap.

## 4. Contact

`messagesService.sendMessage` with **no `listingId`**: a plain conversation. On a thread with no
job, a price sent from the thread's form is a standalone quote that moves no money and says so
(`thread_offer_spec.md` §3). The first line is written for the searcher, in French:
« Bonjour, je cherche un transporteur de A à B[ le 8 septembre]. Seriez-vous disponible ? ».

## 5. Surfaces

- `/carriers` — `CarrierSearchScreen`: three fields (inputs 16 px), « Rechercher », results as
  `CarrierMatchCard` rows. Nothing is requested until the button is pressed. A failed search is
  a `CenteredEmptyState` with a retry (gotchas 9, 24); an empty result sends the person to
  « Publier une demande ».
- Entry points: a button beside the title of « Mes demandes », and « Trouver un transporteur »
  in the profile's quick links.
- `/carriers/[id]` stays a driver's reviews page.

## 6. Errors

`FROM_NOT_FOUND`, `TO_NOT_FOUND`, `DATE_IN_PAST` (422) · `MATCH_NOT_FOUND` (404) ·
`CONTACT_FAILED` (500) · `SEARCH_RATE_LIMITED`, `CONTACT_RATE_LIMITED` (429) ·
`VALIDATION_ERROR` (400). `CarrierSearchError` is registered in `handleError`.

## 7. Test coverage required (met)

`carrier-search.service.test.ts`: window arithmetic, a match on the right day, none on another,
the nine fields and no private column, the searcher excluded, weight 0 to the prefilter, which
town is missing, country default, contact opening a listing-less thread, contact refusing an
unknown `matchId` and a real one asked about a trip it does not make. `carrier-search.dto.test.ts`.

## 8. Not built

A map of trajets, saved searches, alerts when a carrier declares a matching trip (the carrier
side already has `notify_on_match`), and a vehicle or price filter (V15/V19 add the vehicle type
first). Free browsing without a search is refused by rule 4.
