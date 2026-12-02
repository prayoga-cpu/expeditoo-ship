# Client feedback of 1 December 2026 — spec

**Release:** 2.101.0. The full table (33 rows, with state and what each waits on) is the monitor at the top of `STATUS.md`; this file
fixes the behaviour of the rows that were built.

## 1. A driver answers a counter-price where they land (B1)
`CounterResponse` renders on `MyOffers` (`OfferRow`, only while `status === "pending"`) and on `MyOfferCard` (job page). It renders nothing
without a counter-price or a recommendation. Answers, errors and cache invalidation are unchanged (`useNegotiation`).

## 2. Chat card follows the bid (B3, B4, C12)
- On the job lane the card's price is `offer.offer.priceCents` (the bid now), falling back to the card's own on a standalone offer.
- `offersService.withdrawOffer` sets every thread offer with that `offer_id` and status `pending` or `declined` to `withdrawn`, in the same
  transaction. The chat's own withdraw is idempotent with it.
- A pending job-lane card the viewer may answer shows « Accepter · Refuser · Proposer un autre prix » in one wrapping row; the third is a
  link to the job page's negotiation (`#offer-<id>`), shown only when `canCounter`.

## 3. Booking a slot (B5)
A slot is refused with `SLOT_IN_PAST` only when `endsAt <= now`. A slot already started is booked from `now`, never from its past start.
The same rule gates `OfferCard`. Unchanged: bidding closes six hours before pickup (`listing-window.ts`).

## 4. Refresh (B2)
`useJobDetail`, `useJobOffers` and `useMyOffers` refetch on window focus. The application default stays off.

## 5. Forms
- Contact phone (pickup, dropoff): blank or whitespace is valid; a typed value must pass `isValidPhoneNumber`; blank is sent as absent.
- Driver application: `addressLine` and `city` are trimmed and non-empty on client and server; the three address fields carry the required
  marker. `grantRole` is unchanged.

## 6. Photos (C11)
`JobPhotos` draws the request's photos in order; a thumbnail opens a dialog with the image at full size, « Précédente / Suivante » when
there are several, wrapping, and ← / → keys. A request with no photo keeps its illustration.

## 7. Admin payments (C17)
`GET /api/admin/payments` adds `listingReference`, `listingTitle`, `pickupCity`, `dropoffCity` (left join; null when the job is gone). The
table shows them in a « Demande » column linking `/listing/:id`.

## 8. Copy and header (C2, C3, C5, C6)
FR labels « Ville de destination », « Date de retrait », « Objets à transporter »; badge « … France et Étranger ». The bar order is door,
menu, then language and theme (from `lg`). A fourth link « Devenir transporteur » → `/carrier/application`, signed in or not.

## Test coverage required
`offers.service.test.ts` (in-progress slot; withdrawal closes the card), `JobPhotos.test.tsx`, `schemas.test.ts`,
`CarrierProfileForm.test.tsx`, `LandingNavbar.test.tsx`, `LandingSessionCtas.test.tsx`, `client-feedback-2026-11-25.test.ts`.
**Not covered:** the phone layout, the three-button row and the zoom dialog in a real browser.
