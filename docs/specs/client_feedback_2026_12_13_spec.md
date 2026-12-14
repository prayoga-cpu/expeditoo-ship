# Specification: Les messages du 13 décembre — première moitié construite

**Date:** 2026-12-14 · **Release:** 2.127.0 · **Source:** the 23 screenshots of 13 Dec, row by row in
`STATUS.md` §4.9 (V1–V26) and §3a (Nicolas's six answers).

---

| Row | Behaviour built |
|---|---|
| V1 | Bottom-bar label and page title « Livraisons »; the tab empty-state copy reworded. |
| V2 | « Mes informations » first in the profile's quick links, to `/profile#contact`. |
| V4 | Board lead line « Je recherche des transports » above the title. |
| V7 | A second phone, `user_contact_details.phone_2` (migration `0058`), in the contact card, never in a joined `user` row. |
| V8 | The card-nudge and payment-method copy as the client worded it. |
| V10 | « Particulier ou professionnel » note on the driver form and on `/devenir-transporteur`. |
| V11/V12 | `kindChip`: the driver's kind (« Chauffeur particulier » = `driver`, « Chauffeur professionnel » = `carrier`) beside the applicant name in the applications list and as the role chips of the users table; « Demandeur » for anyone holding `shipper`. No data changed. |
| V17 | A hint on the application screen that trips are declared in « Mes trajets », shown once the file is sent. |
| V20 | The three-sentence payment copy. |
| V24 | The incident dialog opens as « J'ai un problème » with « La taille ou le poids ne correspondent pas à l'annonce » first and selected. |
| U7 | Stage chips on « Livraisons » (`stage-filter.ts`): active → en préparation / en retrait / en cours de livraison; past → livrée / annulée. Held in the page. « Mes demandes » already filters by request status; **shipment-stage chips there are not built** (a request has no single shipment). |
| C18 | `carrier_file_history_spec.md`. |
| V5 | `bank_details_spec.md`. |
| V21 | `carrier_search_spec.md`. |
| V6, V26 | Closed by the removal of Stripe Connect in 2.126.1 (the owner's reading; the 2,97 € itself was not confirmed against Stripe). |
| V9 | **Not built**: wallet top-up waits for the lawyer; Nicolas is asked what it is for. |

All strings are in both catalogues; mobile density follows `~/.claude/MOBILE-UI.md`.


## 2.128.0 additions (second half, 2026-12-14)

- **V15 + V19 — a trip's vehicle.** `carrier_routes.vehicle_type` (`little_car | berline | break | small_van | van | truck`), `tail_lift`, `driver_count` (1–10), `max_volume_m3` (0–120), migration `0061`. Type and tail lift are **public** on a trip card of the carrier search (the projection is now twelve fields, `carriers_on_route_spec.md` §4.6); driver count and volume stay private. The form pre-fills the type from the driver's registered vehicle in one tap. `/carriers` filters on both.
- **Evan, 13 Dec — a withdrawal needs an IBAN on file.** `withdrawalsService.request` throws `BANK_ACCOUNT_REQUIRED` (409) when the driver has no bank details; `getBalance` returns `needsBankAccount` and `canRequest` false; `WithdrawalPanel` shows a notice linking to `/carrier/application`. In-house drivers (`kind = private`) are exempt: their application has no bank form.
- **I1 — optional application extras** (`0062`): languages (12 codes), areas served (200 chars), years of experience (0–60), insured yes/no, insurance amount (cleared unless insured). All optional, folded under one line in `CarrierProfileForm`, shown in the applicant's summary and in the admin detail.
- **V14 + V23 — one line.** On a phone the board search collapses to one line (towns · day) after a search and opens on tap; the trip form folds the two country selects under a `<details>` that opens when either country is not France.
- **V16 — the words.** « Je transporte » / « J'expédie » replace « Chauffeur » / « Utilisateur » on the access switcher and the site header's two groups; « Devenir transporteur » and the admin are unchanged.
- **V18 — reading style.** Weight 500 and looser spacing on the pages that are text (legal documents, blog guides). The app screens keep 14 px regular by `MOBILE-UI.md`.
- **V3** — `change_email_spec.md`. **V22** — `board_chips_spec.md`. **R15** — `listing_import_spec.md`.
