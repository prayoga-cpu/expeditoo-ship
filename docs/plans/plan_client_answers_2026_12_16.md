# Plan — the owner's answers of 16 December (2.132.0)

1. **Trip arrival day (V13).** `0063` → schema → DTO → service (`toColumns`,
   `toInput`, update merge) → `trips.api.ts` → `TripRouteFormDialog`,
   `TripRouteCard` → FR/EN strings → DTO test. Spec: `trip_arrival_spec.md`.
2. **Fixed price (V25).** `0064` → schema → `createListingSchema` →
   `listings.service` `toColumns` → `listing-view` (public) → `submitOffer`,
   `counterOffer` → `messages.dal` thread projection → `/create` Budget toggle,
   `SubmitOfferForm`, `ThreadOfferDialog`, `JobDetail`, `JobCard` → error
   strings → service tests. Spec: `fixed_price_spec.md`.
3. **Check from here** (scratch database, demo seed, Chromium 390 px, both
   themes): the two features, the message composer in a conversation (B8),
   opening a driver's message (B7), choosing a trip town (T16), a same-day
   request with an offer (#HSNKRU1M, #DLGSIYBD).
4. **Records.** Close the rows the owner answered or that the check confirms;
   correct the « Cocolis scale » mislabel on R3; recount the portal.
5. Gates one at a time, then `dev`, then the pull request to `main`.
