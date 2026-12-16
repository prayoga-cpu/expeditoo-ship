# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Overview

**EXPEDITOP** (renamed from « Expeditoo » on 2026-11-20; the repo and Vercel project are still `expeditoo-ship`, see `docs/specs/domain_expeditop_fr_spec.md` §7) is the **driver-side app for Expedion demand** in
France. Expedion — the sibling quote product — escalates paid jobs no driver has
taken; approved drivers bid downward on price, ETA and vehicle; **an operator
selects** the winner. Status writes back so the Expedion client never leaves
their app. Revenue is a commission on each completed delivery.

**There are two inlets.** Expedion escalation, and a direct transport request
posted at `/create` by anyone with a session. The second was deleted in
`7a455c0` and restored on 2026-08-26 because the client asked for it back; if
you are reading an older doc that says "Expedion escalation is the only inlet",
that is what changed. **Won-checkout code and goods-auction concepts are still
leftovers** and should be removed, not extended — the only auction here is the
reverse auction on transport.

The two inlets differ in who awards the job, and that difference is load-bearing:
an escalated job is owned by the Expedion system account and awarded by an
**operator**; a direct request is owned by the person who posted it and awarded
by **them**. `offersService.acceptOffer` reads `listing.origin` to tell the two
apart, which is why `origin` is stamped by the service and is **not** a field on
`createListingSchema` — accepting it from the client would let anyone post work
straight into the operator award queue.

**Nobody signs in as the owner of an escalated job.** Those listings belong to a
system account (`EXPEDION_SYSTEM_USER_ID`) that no human logs into, which is why
awarding is an operator permission rather than an owner permission. (This is not
the same as saying nobody holds the `shipper` role — every signup does. See
§"Data Model".)

`ROADMAP.md` is the product source of truth. Read it before planning anything.

**Session discipline is mandatory and enforced.** Every session that changes
this repo ends with a release recorded in four places that must agree:
`CHANGELOG.md` (what a driver, operator or client got) **and its French twin
`CHANGELOG.fr.md`** (same release, translated by you in the same session — what
`/changelog` shows a French reader), `STATUS.md` (why, for
the next engineer), `package.json` and `src/lib/version.ts`. The full rule is
[`AGENTS.md`](./AGENTS.md) §8; `pnpm changelog:check` and
`src/lib/__tests__/changelog.test.ts` fail when they drift, and
`.github/workflows/gates.yml` runs both. `CHANGELOG.md` is the source of truth
the public `/changelog` page is rendered from — do not edit the page instead.

**Current status:** driver-side revamp complete; the Expedion inlet needs a real
payment signal. See §"Where Things Stand".

**Knowledge graph:** `graphify-out/graph.json` is a merged cross-repo graph
covering both this repo and the sibling `expedion_encheres` Flutter client —
node IDs carry a `repo` attribute so you can tell which side of the bridge a
result came from. Query it (`graphify query "<question>"`) before grepping for
architecture, cross-file, or cross-repo questions, especially anything about the
Expedion escalation bridge (`markPaid`, `escalateAfter`, `external_ref`,
`expedion_quotes`). Regenerate with `graphify <path> --update` after either
repo's docs or structure change meaningfully — it goes stale otherwise.

---

## Essential Commands

```bash
pnpm dev            # Dev server (localhost:3000)
pnpm build          # Production build
pnpm lint           # ESLint
pnpm test           # Unit tests (Vitest)
pnpm test:e2e       # E2E tests (Playwright)
npx tsc --noEmit    # Typecheck — the gate that matters during the pivot

pnpm db:generate    # DO NOT USE - see below; hand-write the .sql instead
pnpm db:migrate     # Apply migrations
pnpm db:studio      # Drizzle Studio
pnpm env:audit      # Vercel: is any production value shared with Preview/dev?
```

**`pnpm db:generate` is not usable in this repo.** `0002` left no meta
snapshot, so drizzle-kit diffs the schema against `0001` and re-emits the whole
transport realignment: on a database that already has it, that means `CREATE
TABLE` for tables that exist and — the dangerous part — `DROP COLUMN` for
columns a live deployment still needs. It also numbers the file from its own
count, colliding with the hand-written ones, and stamps a `when` that can be
*lower* than the newest journal entry, which drizzle then skips in silence.
Every migration from `0002` on is hand-written for this reason; write the
`.sql` yourself, add the journal entry with a strictly increasing `when`, and
let `src/db/__tests__/migrations-journal.test.ts` check it.

---

## Core Flow

```
Expedion client accepts a quote and pays
   ↓  POST /api/expedion/quotes/:id/paid sets escalateAfter (+48h)
No driver assigned inside the window
   ↓  cron sweep auto-escalates
Quote becomes a listing (origin='expedion', externalRef=quote id)
   ↓  appears on /expedion
Approved drivers submit offers
   ↓  price + ETA + vehicle + message
An operator compares and accepts one
   ↓  the client pays, shipment created (nothing to pay on an escalated job —
      that client already paid Expedion when they accepted the quote)
   ↓  status writes back to Expedion
Pickup → In transit → Delivered
   ↓  payout recorded; the client's card is not touched again
Payout to driver, two-way review
```

---

## Data Model

| Entity | Meaning |
|---|---|
| `listings` | **A transport job**, not an item for sale |
| `offers` | A carrier's competing bid on a job |
| `shipments` | The execution record, created when an offer is accepted |
| `carriers` / `vehicles` / `carrier_documents` | **An individual driver's** profile, vehicle and KYC file |
| `payments` / `payouts` | Money in (held then captured) and money out |
| `user_roles` | Many-to-many; seven roles |

`listings.origin` (`direct` \| `expedion`) and `listings.external_ref` are the
bridge to the sibling Expedion product. Both legs are wired: escalation creates a
listing, and shipment status writes back so the Expedion client sees progress.
`external_ref` holds the quote id and is the **idempotency key** that stops a
retried escalation minting a second listing.

A request posted at `/create` is `direct`; an escalated quote is `expedion`.
Both sit on the one board at `/expedion` (the route kept its name), and
`origin` decides who awards: the requester on a direct job; an operator — or
an approved driver taking it at its budget — on an escalated one
(`take_job_spec.md`).

**The `carriers` table is person-level.** Applicants are individual drivers, not
haulage companies, so KBIS is not required — an auto-entrepreneur has none.
SIRET still is: a sole trader carrying goods for hire in France has one, and the
column is `NOT NULL`. One vehicle is required because an offer names the vehicle
that will do the job; that is not fleet management.

**Roles (7):** `shipper`, `carrier`, `driver`, `operator`, `support`, `finance`,
`admin`. The canonical list is `userRoleEnum` in `src/db/schema/users.ts` — Zod
schemas must **derive** from it, never restate it. A `driver` executes shipments
and never sees prices, offers or payouts. `shipper` is the **default role granted
to every new signup** (`assignDefaultRole`, `src/server/dal/users.dal.ts`) — a
leftover from the era when shippers posted work. No shipper-facing surface exists,
so the role reaches nothing in the UI, but do not read that as "nobody holds it":
`POST /api/listings` checks for a session and no role at all, so the job-posting
API is live for any signed-in user even though nothing links to it. The Expedion
system account is the owner of escalated listings, not the only holder of the
role. See `docs/specs/roles_spec.md` for the permission matrix.

---

## Architecture (STRICT)

```
UI → Hooks → Client API → REST API → Service → DAL → Database
```

- UI never calls a Service or the DAL.
- API routes never call the DAL directly — always through a Service.
- **Services enforce permissions.** Routes resolve the session and pass it down;
  the DAL is permission-blind. Never inline a role check in a route handler.
- Zod at every boundary. No `any`. Functions under 50 lines.
- Errors: services throw typed error classes carrying a `code` and `status`;
  routes translate them via `src/lib/api-response.ts`.

Full rules in `docs/rules.md` — non-negotiable.

---

## Spec-Driven Development (MANDATORY)

1. Read `ROADMAP.md` for what to build.
2. Write `docs/plans/plan_<feature>.md` — steps, files, dependencies.
3. Write `docs/specs/<feature>_spec.md` — exact behaviour, edge cases,
   validation, error codes.
4. Implement to the spec. No improvisation.
5. Verify against the spec, including its "test coverage required" section.

Specs are the contract used to debug later. They are not optional.

---

## Tech Stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · Tailwind v4 + shadcn/ui ·
Drizzle + PostgreSQL · Better Auth · Ably (realtime) · Stripe Checkout + Connect ·
Cloudflare R2 + Sharp · Resend + React Email · MapLibre/OSM/Nominatim/OSRM ·
next-intl (FR + EN) · next-pwa + Capacitor (Android) · Vitest + Playwright.

---

## Design System

`ROADMAP.md` §7 is canonical. Source of truth for colour is `oklch` in
`globals.css`; the hex table exists so Flutter can match.

- Fonts: Plus Jakarta Sans (UI), Geist Mono (code/numerals)
- `radius` base `0.5rem`; card padding 16–20px; section gap 24px
- Empty states go through `centered-empty-state.tsx`, never ad-hoc
- Page transitions go through `page-wrapper.tsx` / `page-loader.tsx`
- **Light and dark are both mandatory** for every new surface

---

## Where Things Stand

The driver-side revamp is complete, and the requester came back with `/create`
(2026-08-26): an escalated job is awarded by an operator in the client's place,
a direct request by the person who posted it. Tracked in
`docs/plans/plan_phase_a_bidding_core.md` and
`docs/plans/plan_transport_only_refinement.md` (both partly superseded by the
revamp above).

**The repo is in user-testing mode.** Every MVP journey walks end to end through the
UI, but local payments run behind `MOCK_PAYMENTS` and the Expedion escalation demo runs off
a seed script — read `docs/TESTING_MOCKS.md` before trusting anything money-shaped.
**Production does not mock**: `env-assertions.ts` refuses to boot it with the flag on or
without an `sk_live_` key, so an accept there takes real money.
Every mock carries a `TODO(EXPEDITOO-TESTING)` marker; `grep -rn` it before shipping.

**Gates — all green.** `npx tsc --noEmit` 0 errors · `pnpm lint` 0 errors ·
5,824 unit tests pass (2.133.0) · `pnpm build` succeeds. The same gate runs inside
every `dev` and production Vercel build before anything migrates (`AGENTS.md` §4a).

**Done**
- Schema remodelled to the transport model; one clean initial migration
- Goods-auction surface deleted, including its checkout, browse card and categories
- **Shipper surface deleted**, then restored: the job form, `create/success` and
  the my-jobs list came back with `/create` (2026-08-26). `/listings/me`
  renders `MyRequestsScreen` (two URL-held tabs, drafts and scheduled requests
  included, each with its own actions since 2.60.0). A request you cannot find
  again is not a request.
- **`/expedion` job board**: every open job a driver can bid on, from either
  inlet. It was pinned to `origin='expedion'`; the pin went when `/create`
  came back, and `JobBoard` still takes an `origin` prop
- **`/home` is the driver dashboard**: application status, current run, open jobs,
  bids awaiting decision
- **Operator award queue** at `/admin/awards`; `offersService.acceptOffer` accepts an
  operator or admin on Expedion-origin jobs, and bills `listing.shipperId` rather than
  the actor. 35 tests
- Offers engine: atomic accept, concurrency guarantee, idempotency, Stripe compensation
- Listings as transport jobs: DTO, DAL, service, routes. 25 tests
- Driver KYC (person-level): application, private document storage, vehicle, admin
  approve/reject/suspend, expiry cron. 26 tests
- Payments: taken on acceptance, refunded on cancellation, commission at source,
  payout recorded
- Driver UI: shipment list and detail, status transitions, proof-of-delivery upload
- Admin UI: driver application review, award queue, Expedion bridge monitor — the
  last two were previously orphaned and are now in the sidebar
- **Admin user management** at `/admin/users`: last-login column, working "view
  profile", impersonation ("log in as", 60 min, audited in `impersonation_sessions`,
  banner while active), password reset, sign-out-everywhere, account delete.
  `docs/specs/admin_user_management_spec.md`. **A borrowed session never writes
  by itself** — every mutation that fired from a page load (message read
  receipts, `mark-seen`, Stripe customer/SetupIntent/Connect provisioning) is
  suppressed for it via `isImpersonated()`; add a new auto-firing write and you
  must guard it too. **Suspension now bites** — `user.banned`
  was written and read by nobody: it blocks session creation, kills live sessions, and
  `session.cookieCache.maxAge` dropped 7 days → 5 min so revocations are not invisible
  for a week
- Expedion bridge: `POST /api/expedion/quotes/:id/paid` starts the escalation clock,
  and the Expedion payment server **does** call it — `api/confirm-payment.js` in
  `expedion_encheres` verifies the Checkout session with Stripe and posts here.
  Escalation is idempotent via `external_ref` and refuses to release its claim after
  creating a listing; status changes write back
- **Post-payment fork** at `/admin/expedion`: a paid quote reads "Needs a driver"
  and offers both lanes as buttons — assign from the pool, or publish to the
  marketplace — with the auto-publish deadline shown as the fallback it is. The
  price locks at payment (`PRICE_LOCKED`); the correction path is
  `POST /quotes/:id/requote`. Assignment goes through
  `expedionEscalationService.assignDirect`, which escalates and then awards the
  chosen driver through `offersService.acceptOffer`, so both lanes produce the
  same listing + offer + shipment + payment hold. A driver is never attached by
  patching `assignedCarrierId` — that route no longer accepts the field.
  `expedion_quotes.assigned_directly` is what keeps the escalation-rate KPI
  honest, since a pool assignment now mints a listing like an auction does.
  `docs/specs/expedion_post_payment_fork_spec.md`
- Crons: listing expiry, document expiry, escalation sweep, image cleanup — driven by
  `.github/workflows/scheduled-jobs.yml`, not Vercel Cron (Hobby caps crons at 2/project,
  once per day). Repo variable `APP_URL` and secret `CRON_SECRET` set on 2026-10-30;
  **running in production since then** (Admin → Paramètres → « Tâches planifiées »).
- **Mail** goes out from `Expeditop <no-reply@expeditop.fr>` (verified in Resend; `EMAIL_FROM`
  in Vercel Production since 2026-11-24, and on Preview branch `dev`, where `EMAIL_DEV_RECIPIENT`
  sends every dev mail to `prayogadevelopment@gmail.com`, the owner's choice). Test mail end to end with a mail.tm inbox, never
  a person's address. **The domain is `expeditop.fr` (bought 2026-11-20), served at `https://www.expeditop.fr`** —
  not `expeditoo.fr`/`.com`, which belong to third parties. `appUrl()` in `src/lib/app-url.ts`
  owns the origin; `NEXT_PUBLIC_APP_URL` (Vercel, Sensitive) must name it
  (`docs/specs/domain_expeditop_fr_spec.md`).
- Theme-aware loader (light/dark `.lottie` cuts, picked by `resolvedTheme`); one shared
  `BrandWordmark` lockup across sidebar, mobile header and marketing
- FR/EN parity exact, verified by key diff rather than by eye (a leaf count is
  quoted here at your peril — it has been stale three times)
- **Carrier trips** at `/carrier/trips`: one screen, two tabs, as the client asked.
  *Prévus* is the new `carrier_routes` / `carrier_route_dates` pair — routes a
  carrier declares as recurring (weekdays) or occasional (specific dates),
  **private to them**, rendered as a saved query against the board's existing
  `nearLat`/`radiusKm`/`pickupFrom` filters, so there is no matching engine.
  *Effectués* reuses `GET /api/shipments` and joins `/api/carrier/earnings` for
  the money. Pulls `ROADMAP.md` §8 Phase D forward and makes the marketing
  claim about filtering on existing trips true. 44 tests.
  `docs/specs/carrier_trips_spec.md`
- **Billing documents**: `invoicesService.createFromPayment` was dead code —
  called from nowhere but its own test — so no invoice had ever been created.
  It now fires from `settleDelivery`, in its own try so paperwork cannot strand
  a captured payment. `/profile/invoices` was linked from nothing but an email
  body and is now in the profile quick links, with the Cocolis period filter and
  a bundle download. The carrier's half is a **relevé d'activité**, not a
  facture, showing the price less the 10 % commission (`COMMISSION_RATE` is
  0.1, `payments.service.ts`). `docs/specs/billing_documents_spec.md`
- **Two migrations had never run anywhere.** `0009_offer_self_accepted` and a
  second `0010_withdrawals` were absent from `meta/_journal.json`, and the
  migrator walks the journal, not the directory — so production had no
  `withdrawals` table, `GET /api/carrier/withdrawals` answered 500 and "My
  earnings" was a blank page. Renumbered to `0011`/`0012` **above**
  `0010_carrier_routes`, because drizzle applies a migration only when its
  journal `when` beats the newest one already recorded; a backdated entry is
  silently skipped. `src/db/__tests__/migrations-journal.test.ts` now fails on
  an unregistered `.sql`, a missing file, a non-increasing timestamp or a
  duplicate prefix. **Since 2.95.1 the Vercel build migrates**: the dev
  database on a push to `dev`, production on a launch to `main`, each after the
  gate (`scripts/vercel-build.ts`, `AGENTS.md` §4a). **Actions → Migrate
  database** (`migrate.yml`) is now only the fallback for a build that failed
  mid-migration. A laptop still has no way to reach the production database:
  every production variable is Sensitive.
- **Expedion clients** at `/admin/expedion-clients`: the client book, grouped by
  `expedion_quotes.firebase_uid`, server-paginated over 4,592 owners. It exists
  because `/admin/users` structurally cannot show these people — they are quote
  owners and **none** has a `user` row. The account column joins on
  `user.id = firebase_uid` (proof the client authenticated here) and never on
  `user_id`, which is email-matched claiming. Read-only: quotes are edited at
  `/admin/expedion`. `/admin/users` learned `?search=` so the link lands on the
  account. 18 tests. `docs/specs/admin_expedion_clients_spec.md`
- **Cargo asked the way people answer it** on `/create` step 1: weight is six
  brackets rather than an empty spinner, size is a standard format (S…XXL, "a
  bike", "a watch") or exact dimensions, and the dropzone says it takes several
  photos. **The stored shape is unchanged** — a bracket resolves to its
  **ceiling** in `toCreatePayload` and nothing downstream learns a new
  vocabulary, because `TakeJobPanel` matches a vehicle on
  `maxWeightKg >= weightKg` and rounding down would put a 90 kg load in a 50 kg
  van. `over1000` is the one bracket that still asks for a figure, so the 44 t
  the DTO accepts stays reachable. Fixed beside it: the photo cap was 5 while
  its comment claimed to match the server's 10, and "Prendre une photo" shared
  the gallery picker's input so it could not take a photo. 46 tests.
  `docs/specs/cargo_input_spec.md`
- **Role badge in the sidebar**, from `AppSidebarHeader`, so all three shells
  show which access the session carries. Precedence lives once in
  `src/lib/primary-role.ts`; `map-api-user.ts` had its own copy that fell
  through to `roles[0]`, and that array's order is whatever the join returned,
  so a support or finance account could read "Shipper" in the admin table. A
  test asserts the list covers `userRoleEnum` exactly.
- **An offer proposes several time slots, and the award books one.** A driver
  free on the 25th *or* the 27th had to pick one and hope: the offer carried a
  single `estimated_pickup`. A slot is now a day plus a time of day —
  `morning` / `afternoon` / `evening`, the vocabulary the board search already
  speaks — one to twelve of them over at most four days, in `offer_slots`.
  Delivery is one control, not a second calendar: a lead in days, promising
  22:00 local on the day it names, which is what makes a
  delivery-before-pickup offer unrepresentable rather than merely refused.
  **`estimated_pickup` / `estimated_delivery` stayed** and hold the *booked*
  slot — the earliest until one is chosen — so `pickup_asc`, the shipment write
  and the Expedion write-back read the pair they always have. `slots: []` means
  "the job's own window" and is the lane `takeJob` and `assignDirect` take; the
  DTO forbids it over the wire. **The form gates periods, not just days**: an
  offer is refused *whole*, and `SLOT_IN_PAST` / `PICKUP_OUTSIDE_WINDOW` are
  decided per slot while a calendar can only close a day — so
  `offerablePeriods` asks the service's own question at the service's own
  granularity, and a job collecting 09:00–11:00 no longer defaults its one
  allowed day to "en journée" and loses the driver the bid. `SubmitOfferForm`
  and `OfferCard` were translated on the way past — both were hardcoded
  English. 65 new tests, 106 across the suites it touches.
  `docs/specs/offer_time_slots_spec.md`
- **Pickup and delivery photos, with the location burned in.** There was one
  photo: `shipments.proof_of_delivery_url`, a single **public** R2 URL, taken
  only at delivery, by a call that also captured the payment — so "attach
  evidence" and "the goods arrived" could not be separated. It is replaced by
  `shipment_photos`: several photos per stage, each carrying a live
  `navigator.geolocation` fix that is **stamped into the pixels** before the
  object is stored, so no unstamped copy exists anywhere. EXIF is dropped, not
  read — its GPS tags are editable with a text editor, which is the opposite of
  what this is for. **The two moves that change hands are now gated**:
  `→ PICKED_UP` and `→ DELIVERED` are refused without a photo of that stage,
  staff included, and the gate runs *before* any money moves. Storage is
  private, on the `kyc`/`expedion` pattern — `R2_SHIPMENT_BUCKET_NAME`, never
  `R2_BUCKET_NAME`, which the image-cleanup cron sweeps. **There is no update
  path in the stack**: no PATCH, no service method, for the image, the location
  or the timestamps. Removal is admin-only (not operator) and soft. The client
  reads them at `/deliveries/[id]` and — for an escalated job, whose client has
  no `user` row and no party seat — over `GET /api/expedion/quotes/:id/photos`,
  rendered on the Flutter `suivi_de_livraison` screen. 68 tests.
  `docs/specs/shipment_photos_spec.md`
- **The client pays at booking, and the money is taken rather than held.**
  The client asked for it plainly: payment happens once the transport is
  confirmed and chosen, before delivery. Both inlets were half-right in
  opposite directions — a direct job had the right *timing* (money event at
  award) but only placed a hold captured days later, while an Expedion job took
  real money at the wrong *moment* (quote acceptance, before any driver
  existed) and was then charged a **second** time at award. That second charge
  went to the system account that owns escalated listings, which has no card,
  so `authoriseForShipment` threw `PAYMENT_METHOD_REQUIRED` and
  `compensateFailedAward` unwound it: **no escalated job could be awarded at
  all with `MOCK_PAYMENTS` off.** `chargeForShipment` now confirms an
  automatic-capture, off-session PaymentIntent for a direct job, and for an
  Expedion job records `source='expedion'` with no Stripe call — the money
  moved in that app. `settleDelivery` stopped capturing and only settles the
  driver; cancel and revoke **refund** instead of releasing, and refuse
  (`REFUND_NOT_LOCAL`) on money Expedion took. A direct job may not reach the
  board without a card, so `/create` gained a fifth step that collects one —
  nothing is charged there, because the amount is the winning offer and no
  carrier has bid yet. Found on the way past: `PaymentError` was missing from
  `handleError`, so every payment failure on an accept reached the browser as a
  bare 500 and `useJobDetail`'s `PAYMENT_METHOD_REQUIRED` branch had never
  fired. 61 tests. `docs/specs/payment_at_booking_spec.md`

- **The transporter moves the status; the client attests it.** Status was
  driver-only: `updateStatus` accepts `carrier`, `driver` or `staff` and throws
  `FORBIDDEN` for the shipper, so `/deliveries` was read-only tracking and the
  client had no say in the record. They now confirm the two moments goods
  change hands — `PICKED_UP` and `DELIVERED` — in `shipment_confirmations`,
  which is a **separate fact** from `shipment_events`: that table records who
  *moved* the status, not who *agreed it happened*. **An attestation grants
  nothing** — it cannot move a status, capture a payment, close a listing or
  write an event — and that is the only reason the one-tap link is safe to text
  to someone with no account. Two channels: the Expedion app
  (`POST /api/expedion/quotes/:id/confirm`, authorised through
  `expedionService.getQuote`, so a non-owner gets 404 not 403) and a signed
  stateless link (`POST /api/shipments/confirm`, the app's only unauthenticated
  write) that rides on the SMS the bridge already sends rather than a second
  one. `confirmed_by_role` records *who* answered as distinct from `channel`'s
  *how*, so an operator answering for a client never reads as the client. The
  public payload carries **cities, not street addresses** — the link lives 30
  days in an SMS and the dropoff is the client's home — and every write path
  returns a projection, never the audit columns. Statuses relabelled to the
  client's vocabulary: *En préparation*, *En retrait*, *En cours de livraison*.
  The Flutter `suivi_de_livraison` screen grew the matching card. 83 tests.
  `docs/specs/transport_status_confirmation_spec.md`
- **A price offer inside the message thread.** The client asked for a form
  behind a button in a thread, sending a price with pickup and delivery dates,
  beside ordinary messages. It is one `thread_offers` row plus a `messages` row
  pointing at it: `messages.thread_offer_id IS NOT NULL` is the whole
  discriminator, so price, dates and status are read from the join at render
  time and an operator awarding at `/admin/awards` flips the winner's card to
  accepted and every rival's to rejected with **no message rewrite**. Two lanes
  share one form. On a thread about an **open** job it also mints a real
  `offers` row through `offersService.submitOffer`, so the chat feeds the
  reverse auction rather than shadowing it, and accepting in the bubble is
  `acceptOffer` — the one money path. On any other thread, including the
  listing-less one the client screenshotted, it is a standalone quote that
  moves no money and says so. The chat offer proposes **one** slot, never the
  twelve `SubmitOfferForm` allows, and that is what makes accept-in-bubble
  safe: `acceptOffer` needs no `slotId` for a one-slot offer, so there is no
  wrong slot to book. `getThread` computes the whole gate once
  (`contextFor`) and **contains its failure** — a gate that cannot answer costs
  the button, not the conversation. Found on the way past: the job's owner, who
  is exactly who accepts, was getting `viewerCanAward: false`; and
  `useMessageDetail` read `listing.images` where the DAL returns `photos`, so
  the thread header had *always* shown the placeholder. 88 tests.
  `docs/specs/thread_offer_spec.md`
- **The receipt is raised when the money is taken, and it arrives by email.**
  The client asked for an invoice generated after payment, sendable or
  downloadable. Downloading worked; the other two halves did not. The document
  was raised on **delivery** — days after the card was debited, and only if the
  job completed — and the only mail was an English `<h1>` with a *link* and no
  attachment. It is now raised from `paymentsService`, in its own try, from the
  single transition into `captured`; the Stripe webhook was the other capture
  writer and wrote no `capturedAt` and had **no status predicate**, so a retry
  after a refund flipped the row back. **`settleDelivery` keeps its call as a
  backstop.** Predicated on `payment.source === 'stripe'`: an escalated job's
  client was debited *in Expedion*, against a listing owned by a system account
  nobody signs into, and that document could never be corrected —
  `refundForJob` refuses that money outright. **The correction exists because
  the document now precedes delivery**: a refund raises a `credit_note` row,
  negative, on its own `AV-` series, from the one `captured → refunded`
  transition both refund writers go through. Numbers come from
  `document_sequences` rather than `count(*)`, which collided between two awards
  and re-issued a used number forever once any row was deleted — and both of
  `invoices`' foreign keys cascade. **The document says only what it can
  prove**: while the issuer's identifiers are `TODO(EXPEDITOO-LEGAL)` it is a
  *Reçu de paiement* footed "ne vaut pas facture", and filling
  `INVOICE_ISSUER_*` promotes it to a *Facture* with the VAT treatment and no
  code change; a `pi_mock_` charge never prints PAYÉ. French throughout, with
  the billed party frozen onto the row so the emailed PDF and a later download
  are the same document. Found on the way past: `/api/user/invoices` declared
  `from`/`to` and never read them, so the period dropdown filtered the bulk
  download and nothing else; and the public terms still promised funds were
  *held* until delivery. 64 tests.
  `docs/specs/invoice_at_payment_spec.md`
- **A cancellation from the transporter and one from the requester are two
  different verbs.** There was one: `cancelShipment`, reachable by shipper,
  carrier, driver and staff alike, which always refunded and always set the
  listing to `cancelled` — so a van breaking down at 06:00 **destroyed a paid
  client's delivery**, and the transporter was kept out of it only by a boolean
  in a browser hook. **Cancel** now ends the job; **withdraw** takes only the
  transporter off it and the job goes back on the board, which is
  `revokeAward`'s shape finished and handed to the person it belongs to — that
  method was operator-only, reachable from no UI, wrote nothing back to
  Expedion, and handed the re-opened job straight to the expiry cron.
  `reopenForRebid` re-arms `expires_at` and slides the whole pickup window
  forward when the original has passed: without it `findExpired`
  (`status='open' AND expires_at < now`, every 15 min, against an `expires_at`
  of `pickup_from − 6 h` that is already past by award time) eats the job and
  every bid just restored, inside a quarter of an hour. **Both verbs refund** —
  nobody holds a client's money for a job with no driver — and the escalated
  lane's `REFUND_NOT_LOCAL` is caught *by name* and becomes a refund-owed event
  on the quote, while any other failure is stamped `refundFailed` on the
  cancellation event rather than living only in a server log.
  `recordExternalCharge` became idempotent **per listing**: a re-award after a
  withdrawal would otherwise write a second `captured` `expedion` row for one
  quote. The Expedion client hears the truth — quote → `escalated` with
  `assigned_carrier_id`/`assigned_at`/`assigned_directly` cleared *together*
  (leave one and the row falls out of both escalation-KPI buckets), and an SMS
  saying a replacement is being found rather than that their transport is off.
  **The back door is closed**: `PATCH /api/shipments/:id/status` accepted
  `CANCELLED` and reached a path with no reason, no refund and a live listing,
  from `PICKED_UP` where the cancel endpoint refuses. `IN_TRANSIT` gained a
  `CANCELLED` edge so the support lane the copy has always promised finally
  works — it answered `INVALID_STATUS_TRANSITION` to operators. The requester on
  the escalated inlet cancels at `POST /api/expedion/quotes/:id/cancel`,
  authorised through `getQuote` (404, never 403). Found on the way past: a job
  can now carry more than one shipment, so `getByListingId` returns the **live**
  run instead of an unordered `findFirst` — and both verbs now refuse a shipment
  that is *not* the one the listing holds (`SHIPMENT_NOT_CURRENT`), because a
  declined card already left orphaned `PENDING` rows around and stopping one
  would have refunded a different carrier's award. **A retry finishes the work**
  rather than answering "already done": the verbs are four writes across four
  tables and are not one transaction, so a run that flipped to `CANCELLED` and
  then failed on the listing or the bridge was otherwise unrepairable — every
  recovery route lands on the same shipment. Also closed: `DELETE
  /api/listings/:id` would cancel an **awarded** job with no refund and
  `accepted_offer_id` left set, from a client's own screen and from an admin
  button; the re-pointed Expedion charge kept the first driver's price, which is
  what `schedulePayout` reads; a `scheduled` payout survived the refund and went
  on counting as withdrawable; a re-board could publish a five-minute bidding
  window the sweep then ate; `compensateFailedAward` slid the client's dates on
  a declined card with nothing saying so; and an operator cancelling on the
  quote lane was recorded as the client themselves. 103 tests.
  `docs/specs/cancellations_spec.md`
- **The requester sees who already drives their trajet, and reaches them in one
  tap.** `carrier_routes` gave a driver a way to declare the trip they make, but
  it faced one way: the board filtered *jobs* by a driver's trajet, and nothing
  answered the requester's version of the same question. `/listing/[id]` gained a
  second tab — **Transporteurs disponibles** — listing the approved carriers whose
  declared trajet covers *this* job, in the right direction, inside its pickup
  window; **Contacter** opens a thread and posts the opening line. Because the
  thread carries `listingId` it lands on the thread-offer lane, so a cold contact
  feeds the reverse auction instead of shadowing it. **This reverses a documented
  privacy promise, and does it with consent, not silently**: trajets were declared
  under a dialog reading « Vous seul le voyez », so `is_discoverable` defaults true
  for new trajets and the migration backfills every existing row to **false** —
  the pool starts empty and fills as drivers opt in, and the copy was corrected in
  the same change. What crosses the wire is nine fields, pinned by a DTO test that
  fails on a tenth: the carrier, their rating, the trajet's two **cities** and its
  next run days — never an address, a postal code, a coordinate, a vehicle or a
  **user id**. Contact is addressed by an opaque `matchId`, and the service
  **re-runs the match** rather than looking it up: that re-run *is* the
  authorisation, so the endpoint cannot be walked as a carrier directory. No third
  copy of the corridor maths — `isOnPath` decides geometry and
  `upcomingOccurrences` the calendar; the SQL is a bounding-box prefilter that may
  narrow the set and may never decide a match, which it briefly did not (its
  longitude pad scaled at the job's latitude instead of the trajet's mean, making
  the box 6% too tight on a Lille → Marseille trajet). Found on the way past:
  `JobDetail` had **zero** `useTranslations` and was hardcoded English, so it was
  translated to carry its own tab labels; and a requester who is also a carrier
  matched their own job, where `findConversation(u, u, listingId)` — a
  conversation the user is in *twice* — would have posted the opening line into a
  different carrier's thread. **No Particuliers/Professionnels filter**: every
  carrier here passes KYC with a `NOT NULL` SIRET and `legal_form` is optional
  free text, so the two boxes could not partition the set. 107 tests.
  `docs/specs/carriers_on_route_spec.md`
- **A saved card is optional; the card is taken in the accept dialog.**
  Accepting a direct job opens `AcceptPaymentDialog` (job page and job-lane
  chat bubbles): a saved card in one tap, or a card typed on the spot and kept
  only if the requester ticks the box. `GET /api/offers/:id/payment` quotes
  price + fee + total; `POST` authorises **on-session** with manual capture
  (so 3-D Secure is answered by the person at the keyboard); the accept
  captures that intent after `commitAward`, and an accept that fails releases
  it. The intent's metadata names the award and the requester, and is checked
  on capture and on release — an intent id is a string anyone can send. The
  dialog is **deliberately not modal**: a Radix modal blocks pointer events
  and traps focus, and Stripe's 3-D Secure challenge mounts outside it. Job
  postal codes accept **4–6 digits** (`src/lib/postal-code.ts`); a driver's
  own address stays at 5. `docs/specs/pay_at_accept_spec.md`,
  `docs/specs/postal_codes_abroad_spec.md`
- **A thank-you page, weekdays and times of day, and drafts that save**
  (2.59.0, client feedback 2026-10-02). `/create/success/[id]` thanks the
  requester after a publish or a schedule and says nothing about email — the
  sandbox sender reaches nobody but the owner (`request_posted_page_spec.md`).
  A flexible end carries `pickup_days` / `pickup_periods` / `dropoff_days` /
  `dropoff_periods` (0035, jsonb; the full set means unrestricted), shown on
  the summary, the job page and the offer form, and **never enforced** on an
  offer — a flexible job already takes slots outside its window
  (`request_availability_spec.md`). **A draft is never refused for how
  close its pickup is**: `createListing` runs `PICKUP_IN_PAST` /
  `SCHEDULED_PUBLISH_IN_PAST` / `PICKUP_TOO_SOON` only when publishing, and the
  form asks the same question through `publicationProblem`
  (`src/lib/listing-window.ts`) on the dates step. A draft still has to pass
  the schema — required fields, dates that agree with each other. A flexible range starting today starts at the first slot still
  usable; before, "today" meant midnight and could never be published
  (`publication_timing_spec.md`).
- **Drafts you can finish, requests that stay private, numbers as typed,
  takes on escalated jobs only, payouts only for delivered jobs** (2.60.0,
  the owner's items 10–14). **Privacy**: every listing leaves through
  `listing-view.ts` by audience (gotcha 16); the board needs a session and its
  location filters run at the viewer's precision (rounded SQL below
  `vetted`, failing closed); accept, take, cancel and withdraw answer ids and
  the caller's own offer, never a relation graph (`toAwardView`,
  `acceptOfferForCaller`). **Drafts**: `GET|PUT|DELETE
  /api/listings/:id/draft` and `POST …/unschedule`; `saveDraft` writes every
  optional column (gotcha 19); `publishScheduled` works under a row lock;
  `listings.published_at` (0036). **Numbers**: `NumericInput` keeps a
  deletion's zeros until blur, so « 200 » → « 100 » never reads « 10 »
  (gotcha 18). **Take**: `TAKE_NOT_AVAILABLE` on a direct request.
  **Payouts**: one writer (gotcha 17); a status move is a compare-and-set, so
  a double « Livré » settles once; a withdrawal that loses a race answers
  `WITHDRAWAL_ALREADY_SETTLED`. No IBAN rail — the client and their lawyer
  decide first (STATUS 2.60.0). `listing_privacy_spec.md`,
  `draft_requests_spec.md`, `numeric_input_spec.md`, `take_job_spec.md`,
  `payout_safety_spec.md`
- **« Devenir chauffeur » from the shell** (2.61.0). The access switcher's
  row, a green sidebar entry in user mode and the mobile applicant slot open
  `DriverOnboardingDialog` before an application exists, then show its
  status. Every way to `/carrier/application` goes through
  `useApplicationNav`, which leaves Admin mode **before** the push; the old
  row did not, and `MainLayout` bounced the page back to the panel. The
  banner no longer says « approuvé » to an account without driver roles.
  Nothing here grants a role. `become_driver_spec.md`
- **Saved addresses, one per end** (2.62.0). `addresses.used_for`
  (`'pickup' | 'dropoff'`, null = either; `0037`) lets `/create` fill each end
  with its own address. `autoPickAddresses` (`create/address-book.ts`) runs
  **once per form** from `useJobForm.prefillAddresses`, never puts one address
  at both ends, fills the delivery only from an address kept for deliveries,
  and never touches a resumed draft. The saved addresses are a `Select` per
  end. `sameEndpoint` raises `create.validation.sameAddress` ahead of
  `tooClose`, shown live under the delivery and toasted on « Suivant ». A
  preset name is **stored as its id** (`home`) and translated on display
  through `addressDisplayName` (`src/lib/saved-address.ts`), which also reads
  the `profile.address.labelPresets.*` paths the profile form once stored
  by mistake. `/profile` lists every address. `saved_addresses_spec.md`
- **The client's feedback of 7–8 October** (2.63.0), tracked item by item at
  the top of `STATUS.md`. A flexible direct request takes offers until 6 h
  before its pickup window **ends** (`biddingRunsUntil` / `biddingDeadline`,
  `src/lib/listing-window.ts`); what may be published is still decided on the
  start, and escalated jobs keep the start-based deadline because their take
  lane books `pickupFrom`. Sign-up asks Prénom / Nom / Pseudo (`user.first_name`,
  `last_name`, `alias`, migration `0038`; `name` is composed server-side in the
  user-create hook). `/profile` has « Coordonnées personnelles » — a phone and a
  relative's phone in `user_contact_details`, **its own table so no `user: true`
  join carries them**, read by the owner and staff only. « Mes trajets » has
  four tabs, « Mes factures » became « Historique des transactions » with a
  carrier tab, « J'ai une demande » moved to `/help`, « Détails » is optional,
  the bottom bars are `88px + env(safe-area-inset-bottom)` tall.
  `client_feedback_2026_10_spec.md`
- **Launch readiness** (2.64.0, the client's « Stripe and informations of
  payment (Airtable or other)? »). `/admin/settings` now carries three cards.
  **Company details** live in `company_identity` (one row, admin/finance) and
  `invoiceIssuer(stored)` reads them over the `INVOICE_ISSUER_*` variables
  field by field — a document is a *Facture* only with a **stated** legal name
  plus form, office, SIRET, RCS and a VAT position; `/legal-notice` fills from
  `GET /api/public/company`. The **Stripe check** (`GET
  /api/admin/stripe-status`) reports key modes (never keys), the account, the
  webhook endpoints by kind, the last verified event
  (`stripe_webhook_heartbeat`, stamped by `handleWebhook`) and the first
  non-`pi_mock_` charge. **Payouts** stay request → approve → paid by hand,
  and the queue now shows IBAN/BIC last four. **`GET|PUT
  /api/expedion/me/profile`** is where the Flutter app keeps names, phone and
  address instead of Airtable USERS. Airtable and n8n still run the client's
  *current* Expedion app — do not switch them off before the new one ships.
  Since 2.64.1 the webhook also marks an Expedion quote paid from
  `payment_intent.succeeded` (`metadata.recordID`, exact accepted price), so
  the new app needs neither n8n nor the browser redirect — provided its own
  Stripe key is this account's live one (STATUS → Operator to-do).
  `launch_readiness_spec.md`

- **Nicolas's review of 21 October** (2.65.0), point by point in the monitor
  at the top of `STATUS.md`. Supervision's « À traiter » is the whole worklist
  (`ACTIONABLE`, counted once; the badge used to sum three queues over all
  quotes while the tab filtered the 25 newest). Every quote has our number,
  « DEV-NNNNN » (`expedion_quotes.reference`, `0040`). Jobs read
  « PAR-CLA-100018 » (`formatListingReference`; the number is still the
  identity). Shipments name the driver through `shipmentService.adminOverview`.
  The award queue adds a read-only « En attente d'un chauffeur » section.
  « Urgent » is derived (`src/lib/urgency.ts`, open and < 48 h). The job page
  pins its identity bar and swipes its two ends on a phone. Requests show as
  list / cards / detailed (`RequestViews.tsx`). Message search reads towns,
  routes and references. Auth mail calls `assertSent`, so a Resend refusal is
  logged. `client_feedback_2026_10_21_spec.md`

- **Nicolas's answers of 28–29 October, part one** (2.66.0), monitored at the
  top of `STATUS.md`. A job's reference is the bare number again
  (`formatListingReference(reference)`; « PAR-CLA- » still parsed); the admin
  tables lead with N° · Départ · Arrivée · Demandeur. « Immédiat » beside
  « Urgent » (`isImmediate`, `src/lib/urgency.ts` — both refuse a row past its
  bidding deadline). Supervision's « Récents » pages every quote from
  `GET /api/admin/expedion/quotes`. Drivers are **Actif / Absent / Suspendu /
  Désinscrit**: `deregistered` is a status (`0042`), **absence is two columns,
  not a status**, so it ends on its date without a sweep — every new-work path
  asks `mayTakeWork` (`src/lib/carrier-availability.ts`); add a new one and it
  must too. Admins are told of every submitted application. Apple Pay / Google
  Pay are `auto` in the accept dialog. `client_feedback_2026_10_29_spec.md`
- **Choosing and negotiating** (2.67.0). On a direct request an operator marks
  one offer as Expeditoo's pick (`offers.proposed_at`, `0043`) and the
  requester still pays through the accept dialog — **a recommendation, not a
  status**; nothing awards but `acceptOffer`. The requester sends a
  counter-price (`counter_price_cents`, ≤ 5 rounds) and the carrier accepts,
  keeps or revises; whatever `price_cents` is when the requester accepts is
  what is charged, and a price that moved mid-dialog is refused at capture.
  `proposedBy` never leaves the server (`withoutProposer`).
- **Maps, payouts, texts, a planner** (2.68.0–2.70.0). « Mes demandes » has a
  map view (`RequestsMap`); the board search takes « Ma position » and draws its
  area. A goods incident from the client or staff **holds** that payout
  (`DISPUTED`), the driver is emailed for every payout and texted on a client
  message or an accepted offer (`driverSmsService`, Twilio not yet configured),
  and `release-payouts` sends Connect transfers 48 h after delivery — inert
  until Connect, the lawyer and the crons say yes. `/carrier/planner` times a
  trip by motorway and without through **Valhalla** (`VALHALLA_ROUTE_URL`,
  optional `VALHALLA_API_KEY` for a hosted one), because the public OSRM server
  refuses `exclude=motorway`. Not `@valhallajs/valhallajs` — 261 MB of native
  bindings plus self-built tiles, beyond a Vercel function.
- **A pinless request is placed, not refused** (2.73.0): `listingPinsService`
  looks a missing pin up from the address, then the town, at award
  (`loadAwardable`, `acceptOffer`) and at posting (`createListing`,
  `saveDraft`); `COORDINATES_REQUIRED` is left for an address that cannot be
  found at all. Test suites that build the offers/listings services mock it.
- **No dead ends** (2.75.0, `no_dead_ends_spec.md`): every refusal in the
  accept dialog names its next step (`NEXT_STEPS`); a live direct request can
  be changed (`POST /api/listings/:id/unpublish` → draft → the form, so the
  publish path stays one) or cancelled (`cancelListing`, now a
  compare-and-set); an ended one is posted again as a copy
  (`listingsDal.copyAsDraft`); `RequestActions` carries all three. Failed reads
  go through `LoadErrorState`, empty states lead somewhere
  (`common.nextSteps`), and `src/__tests__/no-dead-ends.test.ts` holds it.
- **Payment alternatives** (2.77.0, `payment_alternatives_spec.md`): a new
  payment in the accept dialog takes whatever the Stripe Dashboard switches on
  (`automatic_payment_methods`, manual capture) — card, Link, PayPal once on —
  while the saved-card lane stays `["card"]`. PayPal leaves the page; the
  return (`useAcceptReturn`, `acceptOffer` + Stripe's `payment_intent`) reopens
  the dialog, which finishes the award once. Never name a method list on a new
  payment again: the Dashboard is the switch.
- **The request form, as the client asked on 31 October** (2.76.0,
  `0045`), monitored at the top of `STATUS.md`. A **move** is a job kind
  (`listings.job_kind`, surface or volume, weight derived in `src/lib/moving.ts`;
  `/create?type=moving`). Each end has a **country** (`pickup_country` /
  `dropoff_country`, ISO, default FR): postal format, map, search and box all
  come from `src/lib/countries.ts`. `LOCATION_TYPES` lives once in
  `src/lib/location-types.ts`, with `auction_house`, which is what every
  escalated pickup now is. Floors are asked wherever there are floors and are
  finally **shown** (`useEndpointText`). The address book is always on « Où »,
  grouped by end, pin or no pin. « Ni protection ni emballage » is derived
  (`hasNoPackaging`), never stored. `client_feedback_2026_10_31_spec.md`
- **The owner's decisions of 30 October** (2.71.0): a paid quote's
  auto-publish can be **parked** (`AutoPublishControl`, `escalate_after =
  null`); **payouts stay manual** — `release-payouts` has no route and no
  schedule, because production holds an active Connect account and a schedule
  would move real money; `carriers.kind` (`0044`, everyone `professional`);
  driver alerts go by **email and text** (`driver-alerts.service.ts`).
- **Request assistant** (2.86.0, `request_assistant_spec.md`): a box on
  `/create` step « Quoi » reads a typed or dictated sentence into form values —
  item, size, weight bracket, a town at each end — through
  `requestAssistantService` (OpenAI, `OPENAI_API_KEY`; no key, no box).
  **It fills the form and never posts**: its answer has no pin or `origin`,
  and a budget only when the person wrote the figure (N2, 2.114.0 — checked
  against the text, never estimated); the service must not grow a path to
  `listingsService`. Since
  2.91.0 it does read a pickup and a delivery **date** — validated in the
  service against today in Europe/Paris, never clamped, never in
  `jobFormSchema` (gotcha 15). The
  postal code is the person's or the map's, never the model's. Once it fills
  an end, the address book stops auto-filling (`addressesPrefilled`).
- **The client's feedback of 19 November** (2.91.0), 38 points monitored at
  the top of `STATUS.md`; `client_feedback_2026_11_19_spec.md`. Verification
  mail can be resent and an unverified sign-in lands on `/verify-email`
  (a failed send is visible **on the resend only** — sign-up and sign-in
  swallow it on purpose); a French welcome mail follows verification. A title
  suggestion on `/create` never overrides a weight or size chosen by hand
  (`useCargoChoices`). « Date précise » has « N'importe quand » (that day,
  06:00–22:00, not flexible). Refusing a chat offer tells the transporter and
  leaves both sides a next step (`thread_offer_spec.md` §13).
  `/admin/users/[id]/activity` is **read-only** — GET routes, selects only —
  and must stay so. The phone's bottom bar carries « Mes demandes »;
  « Devenir chauffeur » lives in the access badge's menu. `globals.css` has a fallback block for browsers
  without `color-mix()` (iOS 15–16.1), matched on whole class tokens.

- **The open points of 19 November, decided** (2.94.0). The client's
  « private » driver **is** the in-house kind: the application opens on a
  radio, labels come from `carrierKindLabel`, approval sends a French mail —
  and **approval is never automatic**, because it grants the `vetted` view
  (`driver_types_spec.md` §3.1). Driver identifiers accept foreign formats
  (`french-identifiers.ts`); only `carrier-routes` still wants 5 digits.
  `JOB_COUNTRIES` is all 249 ISO codes in two tiers; `rule()` no longer falls
  back to France, and a generic country's postal code may be `''` — print it
  guarded. The board search is one card that applies on « Rechercher »; `q`
  matches the title and reference only. Messages show `alias`. The
  root font is 16 px at every width (the 17 px step below `lg` went with the
  mobile density pass); still size things in rem.
  `docs/site_pages_actions.csv` is the client's page-and-action sheet.

- **An access code, the theme, first paint, the home page** (2.96.0). The
  verification mail carries a 6-digit code (`email-code.service.ts`, the
  `verification` table, hashed, 5 attempts) beside Better Auth's link — never
  the `emailOTP` plugin (passwordless sign-up, skips `afterEmailVerification`).
  **`guardOAuthLink` must stay**: it removes the password of an unverified
  account before Google is linked to it (pre-registration takeover). The theme
  follows the in-app toggle only — `enableSystem` and `enableColorScheme` off,
  `color-scheme: only light` — and **every route now renders on the server**:
  `LocaleProvider` and the Ably connection no longer swap the tree, so a
  component that reads `window`/`localStorage` during render is now a
  hydration bug. The home page has a public `GET /api/public/recent-requests`
  (public projection only) and `/create` reads `?title=&from=&to=&date=`.
  `email_access_code_spec.md`, `landing_2026_11_spec.md`

- **The home page on the shipit.framer.ai patterns** (2.97.0,
  `landing_2026_11_spec.md`). Lenis smooth scroll runs on the home page only
  (`landing-scroll.ts`; never on touch or reduced motion) — never add it to the
  app shells, which scroll inside `<main>`. The hero search card is the
  client's coly2go reference: restyle around it, never change its fields or
  its GET form. Section reveals hide content only after a script marks it, so
  the server HTML stays readable. Media are CC0 with credits beside them.

- **A dev deployment that cannot reach production** (2.91.1,
  `environments_spec.md` §10–11, `plan_dev_environment.md`). `dev.expeditop.fr`
  is the Preview scope bound to git branch `dev`; its own Neon branch, R2
  buckets, auth/cron secrets and Stripe test keys. Its Vercel build migrates
  the dev database and only that (`build-migrate.ts`); « Refresh dev database »
  mirrors production **anonymised** (never a raw Neon reset — that would copy
  KYC keys and password hashes to a public host). **`R2_BUCKET_NAME` was one
  value for Production and Preview** — the one share no boot guard catches,
  because `cleanup-images` deletes whatever the database does not reference.
  `pnpm env:audit` fails on it. The operator half is in STATUS → Operator to-do.
- **Dev first, then a gated launch** (2.95.1, `AGENTS.md` §4a,
  `environments_spec.md` §12). Live since 2026-11-24: Neon schema-only branch
  `dev` (`ep-late-night-aw6o8h4v`) filled by the anonymised refresh,
  dev.expeditop.fr behind Vercel login. Work and validate on `dev`; `main`
  takes a pull request from `dev` only, once `gates`, `release-source` and
  `Vercel` are green; the production build re-runs the gate, refuses an
  unmarked destructive migration (`-- release:allow-destructive <reason>`),
  migrates production and builds. The gate runs with the toolchain only in
  its environment (`gateEnv`), because a production build holds live keys.

- **Every string read in both languages, the generated look removed, the app
  shown on the home page** (2.98.0, `copy_and_design_audit_2026_11_spec.md`,
  `landing_app_tour_spec.md`). 556 catalogue corrections and 217 dead keys
  removed; server-written notifications are **French** (no account carries a
  locale); the catalogues are canonical JSON. Status colour is five **tones**
  (`src/lib/tone.ts`, `.tone-*` in `globals.css`) — gotcha 26. The six
  signed-out screens share `AuthShell`. The site header keeps **two doors**.
  `pnpm db:seed:demo` builds fictional accounts with four months of history
  (local databases only); `scripts/capture-app-tour.mjs` takes the pictures
  of `LandingAppTour` (« Dans l'application », `#app`) from them. **The legal
  pages are stale in substance since `/create` returned** — STATUS 2.98.0.

- **The open feedback of December, built** (2.115.0–2.120.0; the portal at the top of `STATUS.md` has every row).
  An open request with a pending offer **survives its bidding deadline** until the pickup window ends
  (`findExpired`, `expiry_rule_spec.md`). A delivery photo may have **no position** (`photo_without_location_spec.md`).
  A first publication needs a **phone** (`PHONE_REQUIRED`; a suite that publishes must mock `userContactDal.phoneOf`), and
  the two sides of a **paid** run read each other's phone through `shipmentContactService` only (`phones_spec.md`).
  **Favourites** exist only between people who shared a run (`favourites_spec.md`). The home page draws requests on a map
  from **town-rounded** points (`toTownPoint`); `/devenir-transporteur` is the public carrier page. **A new request opens
  without a session, on `/demande`** (public, outside the app shell; `/create` sends a visitor there): the request is kept on the device and the account is asked for at « Publier » — nothing is written
  server-side for a guest, and no guest path may grow one (`guest_request_spec.md`).

- **`/create` on a phone, and timing per end** (2.121.0–2.122.0). Each step of the request form folds its optional
  fields behind one « Plus de détails » (`MoreDetails.tsx`; **a folded field must join its step's `held` expression**,
  or an answer or an error sits out of sight) and the action row is pinned; `scripts/measure-create.mjs` holds the
  targets (`create_redesign_spec.md`). The delivery answers « dates fixes ? » for itself (`dropoff_is_flexible`) and a
  precise pickup may name up to six days (`pickup_windows`, `0055`): **`pickup_from`/`pickup_until` are always the
  envelope**, `is_flexible` still means the pickup, and an offer's slot must overlap one of
  `pickupIntervals(listing)` (`timing_per_end_spec.md`). The offer's delivery is still a lead in days (T6, spec §5).

- **A phone and an address are required of every account** (2.124.0, `required_contact_spec.md`). `RequiredContactDialog`,
  mounted in `MainLayout` and `DriverLayout`, holds the app until both are given; staff and a borrowed session are never
  asked, and it never opens while its status is loading or failed. `PUT /api/users/me/required-contact` only fills what is
  missing. A suite that renders a shell stubs the dialog. This amends `phones_spec.md` §1.

- **An account is deleted in place, never removed** (2.125.0, `account_deletion_spec.md`). Every foreign key into `user`
  cascades, so removing the row took the other party's runs, invoices and chats. `accountClosureService` strips the row
  (`deleted_at`, name « Compte supprimé », e-mail parked on `.invalid`), refuses while a run is under way, and mails the
  person. Never call `usersDal.deleteUser` for a real account. « Suivi » has a « Calendrier » tab
  (`GET /api/shipments/calendar`, nine fields, no price; `delivery_calendar_spec.md`).

- **A trajet with stops, and the thread's real scroller** (2.126.0, `client_answers_2026_12_13_spec.md`).
  `carrier_routes.waypoints` (`0057`) holds up to three stops; **assemble a trajet's path with `trajetPoints` only**
  (`src/lib/route-match.ts`), and a trajet with stops skips the SQL bounding box. In a conversation the shell's `<main>`
  scrolls, not the message list: read the position through `scrollerOf` (`MessageDetail`), never the list alone.

- **`/help` is a page of the site** (2.122.1, `public_help_spec.md`): `(marketing)/help`, no session needed; the
  app's help (request card, chat) is `/profile/help`. `(main)/layout.tsx` reads the session on the server and gives
  a visitor `VisitorFrame`, never `MainLayout` — the only `(main)` page a visitor reaches is `/listing/:id`. A new
  app route that must not be public goes in the proxy's `protectedRoutes`.

- **A carrier search, bank details, a file history** (2.127.0, `carrier_search_spec.md`, `bank_details_spec.md`,
  `carrier_file_history_spec.md`). `/carriers` asks the job tab's question without a job (two towns, a day): signed-in,
  opted-in trips only, the same nine public fields, contact authorised by re-running the search. **A driver's full IBAN
  and BIC are now kept** — AES-256-GCM, `BANK_DATA_KEY`, own table `carrier_bank_accounts`, readable by admin and finance
  only through `carrierBankService.reveal`, which logs a `bank_viewed` event; **this amends gotcha 5**, and with no key
  nothing new is stored. `carrier_file_events` records every transition of a driver file, read in a « Dossier » tab that
  keeps the activity service read-only. A service error must be a typed class registered in `handleError`, or it answers 500.

- **The rest of the 13 December list** (2.128.0, `listing_import_spec.md`, `change_email_spec.md`, `board_chips_spec.md`,
  `client_feedback_2026_12_13_spec.md`). A trip carries a vehicle type, tail lift, drivers and volume (`0061`); type and tail
  lift are public, so the carrier projection is **twelve** fields. A withdrawal needs an IBAN on file (`BANK_ACCOUNT_REQUIRED`;
  in-house drivers exempt). The board has five URL-held chips. An e-mail changes by a code to the new address, with a notice to
  the old one. The application takes four optional extras (`0062`). **« Importer » on « Mes demandes » reads a CSV, maps columns
  by synonyms then by the model (headers and three sample rows only, never values) and creates drafts from our own rewritten
  file only** — never published, never from a foreign file. « Je transporte » / « J'expédie » replace « Chauffeur » /
  « Utilisateur » on the switcher and the site menu.

- **A tinted page and a shell with no lines** (2.129.0–2.130.0, `page_surfaces_spec.md`). The page is `#F0F4F9` / `#121416`,
  cards one step lighter; the top bar and sidebar take the page tint and carry **no border**. The bar's edge is the lift:
  `data-lifted` from `useScrollChrome`, read by `CHROME_LIFT` / `CHROME_BAR` — use those on a new frame, never a hairline. The
  hook also sets `<main>` to its top on a pathname change (layout effect; a page that places itself must do so in a passive
  effect, as `MessageDetail` does). `src/__tests__/page-surfaces.test.ts` holds it.

- **A page form pins its actions with `PinnedActions`** (2.131.0, `create_redesign_spec.md` §3.3): sticky below `lg`, at
  `--pinned-bottom` (the padded shells set `0px`), dropping by `--pinned-drop` when the bottom menu hides. Never a `fixed`
  row, never the reserve added by hand. Date boxes have no native appearance (iOS overflow). French says « retrait » for a
  pickup, never « enlèvement » — and also for a withdrawal of earnings.

- **A fixed price and a trip's arrival day** (2.132.0, `fixed_price_spec.md`, `trip_arrival_spec.md`). `listings.is_fixed_price`
  (`0064`, public): `submitOffer` takes the budget or answers `PRICE_FIXED`, `counterOffer` refuses; the requester still chooses
  and pays in the accept dialog — never turn it into a take or a charge at publication. `carrier_routes.arrival_offset_days`
  (`0063`) is private and nothing matches on it. A tap on `MessageRow` is ignored only for a selection inside that row.

- **A wallet** (2.133.0, `wallet_spec.md`; built on the owner's word of 16 December, the lawyer not yet heard).
  `wallet_transactions` (`0065`) is a ledger and the balance is its sum — never add a balance column. A card top-up is credited
  by the webhook or the return page, whichever comes first (`walletDal.settle`, compare-and-set); **a bank transfer is credited
  only by admin or finance, by hand**. Paying is `acceptOffer({ payWith: "wallet" })` → `chargeForShipment`, one transaction
  behind the account's advisory lock, `payments.source = 'wallet'`; its refund goes back to the balance. `wallet.service` must
  not import `stripe.service` (cycle). No cash-out, no transfer between accounts, no part-payment: do not add one without a spec.

**Not done**
- **`EXPEDION_APP_ORIGINS` is set in Vercel Production but not in `.env.local`**,
  so `user.origin` reads `expedion` on the deployment and never locally — an
  account created since it was set wears the right badge in `/admin/users`, one
  created before it does not, and one created on a laptop never will. It
  back-fills nothing, deliberately (`admin_user_management_spec.md` §1.2).
  `/admin/expedion-clients` does not depend on it.
- **The photo burn-in needs a bundled font on Vercel.** librsvg finds fonts
  through fontconfig, i.e. through whatever the host provides. The band renders
  correctly in local development; on a host with no system fonts it renders
  without glyphs. The fix is a TTF in the repo plus `FONTCONFIG_PATH` — a
  licensing and bundle-size call, not a code one. The database row is
  unaffected and every surface prints the same three lines as text beside the
  photo, so a fontless deployment loses the convenience, not the evidence.
  `TODO(EXPEDITOO-TESTING)` in `photo-stamp.service.ts`.
- **Real Stripe charging is live in production and was exercised on
  2026-11-26** (a €1.10 accept, refunded by cancelling, credit note raised;
  the webhook reached `www.expeditop.fr` with a live event — STATUS 2.99.3).
  Admin → Paramètres → « Paiements Stripe » reads the same from inside
  production. `MOCK_PAYMENTS` is unset in Vercel, so an accept takes real money
  through the accept dialog; production's `payments` rows are two real,
  refunded charges (31 Oct and 26 Nov) and three beta-seed mocks. Locally the flag still
  short-circuits the charge, and a `pi_mock_` row is a captured payment with
  no money behind it (`docs/TESTING_MOCKS.md` §1).
- **Driver pay on either lane.** Escalation hands the driver the full
  `acceptedPriceCents` as the bid ceiling; direct assignment writes it as the
  offer price. The commission split (`ROADMAP.md` §10) is what decides how much
  of that is actually theirs, and it is still unnamed.
- **Commission split on Expedion-origin jobs is undecided** (`ROADMAP.md` §10).
  `budgetCents` is what the client already paid; the margin is whatever the driver
  bids below it. Payouts cannot go live until this is named.
- **Stripe Connect is off the site (2.126.1, `stripe_connect_removed_spec.md`).** The client asked on 13 December, after an
  account of his was compromised. No card on « Mes gains », no `/api/stripe/connect*`, no `release-payouts` route or schedule;
  `payoutReleaseService` and the Connect methods of `stripeService` are kept unreachable. **Do not bring a door back** without
  the client's word and the spec changed first — `src/__tests__/stripe-connect-removed.test.ts` fails if one returns. Card
  payments are untouched. Payouts are the manual lane below.
- **The manual lane: payouts recorded, never sent.** A payout goes `scheduled` (written at
  delivery) → `processing` (claimed by a withdrawal) → `paid` once an operator
  records a bank transfer made by hand outside the app. How a driver should
  really be paid — a plain SEPA transfer from the platform's own bank, or a
  licensed provider — waits on the client and their lawyer (STATUS 2.60.0,
  Operator to-do). The IBAN a driver types is kept as its last 4 characters
  only; the account an operator transfers to is the one on the RIB the driver
  uploads with their compliance documents
- Realtime shipment data: the Ably path exists on both ends but is not connected
- `seller`/`buyer` vocabulary still in ~50 files (live paths fixed; the rest cosmetic)
- Marketing copy still describes a two-sided marketplace and oversells (live
  bid refresh, 24 h verification). The J+7 payout promise went in 2.60.0
- E2E proving the exit criteria end to end

## Gotchas

1. **No goods-auction concepts.** No `bids` on items, no `orders`, no `sellers`
   or `buyers`. The requester's surface is `/create`, « Mes demandes » and
   the job page; it posts transport, never goods.
2. A listing is a *job*. `budgetCents` is what the Expedion client already paid,
   **not a cap** — it is the ceiling the platform's margin comes out of.
3. Lowest price never wins automatically. On a direct request the
   **requester** chooses and pays in the accept dialog; on an escalated job an
   **operator** chooses, or an approved driver takes it at its budget.
   `takeJob` answers `TAKE_NOT_AVAILABLE` on a direct request — a take there
   would award a job nobody chose and charge a card nobody presented.
4. Money is **taken when the transport is chosen**, not on delivery — the client
   pays at booking (`docs/specs/payment_at_booking_spec.md`), and that is when
   the receipt is raised and emailed (`invoice_at_payment_spec.md`). Delivery
   settles only what the driver is owed, and cancelling **refunds** rather than
   releasing a hold — which raises a credit note, because the document was
   issued before the goods moved. The payer is `listing.shipperId`, never whoever clicked accept — and
   on an escalated job nobody is charged here at all, because that client paid
   in Expedion. `payments.source` records which of the two happened; it is not
   `listings.origin` under another name.
5. KYC documents are private. Never serve them by direct URL. A typed IBAN is
   kept in full **only** encrypted in `carrier_bank_accounts` (2.127.0, readable by
   admin and finance alone) and otherwise as its last 4. (The RIB a driver uploads carries
   the full IBAN; it is a KYC document like the others, in private storage.)
6. No feature flags, no backwards-compatibility shims. Make changes directly.
7. Docs under `docs/specs/` and `docs/plans/` written for the v1 goods
   marketplace are stale. The Phase A specs listed above are current.
8. **Never restate the role enum.** Derive from `userRoleEnum`. A restated copy
   in `user.dto.ts` silently broke every admin role assignment.
9. **A query hook that returns `null` on failure renders a blank page.** That is
   what hid the withdrawals 500 for as long as it did — no heading, no error,
   nothing to retry, and the only evidence in the browser console. Give every
   `useQuery` surface an `isError` branch.
10. **A confirmation is not a status change.** The client attests; only the
   transporter moves the run. Nothing in `shipment-confirmations.service.ts`
   may start writing `shipments.status`, `shipment_events`, a payment or a
   listing status — the public unauthenticated link is only defensible while
   that holds, and a test asserts it directly.
11. **Cancelling and withdrawing are different verbs and must stay different.**
   The requester ends the job; a transporter only comes off it and the job goes
   back on the board. Never route a transporter through `cancelJob` — it answers
   `USE_WITHDRAW_ENDPOINT` on purpose — and never let a re-board skip
   `reopenForRebid`, whose whole job is re-arming `expires_at` before the
   15-minute expiry cron eats the job and every bid just restored.
12. **`shipments.status = 'CANCELLED'` has exactly one writer**, and it is
   `shipment-cancellation.service.ts`. `updateStatus` refuses the value and the
   status route no longer accepts it; a driver-side button wired to
   `PATCH /status` was one line from cancelling with no reason and no refund.
13. `.prettierc` is misnamed (missing an `r`), so Prettier never loads it and
   falls back to `trailingComma: "all"`. Running Prettier reformats whole files.
   Match surrounding style by hand instead.
14. **The app shells scroll inside `<main>`, and `<main>` is `relative` on
   purpose** (`MainLayout`, `DriverLayout`, `AdminLayout`). An absolutely
   positioned descendant with no positioned ancestor inside the scroller —
   `sr-only` is one — takes the viewport as its containing block: `<main>`
   neither clips nor scrolls it, the document grows to wherever it sits, and a
   second page-level scrollbar slides the whole shell over blank space. That
   was a client-reported bug on `/create` (2.56.0). Keep the `relative`.
15. **No rule in `jobFormSchema` may compare a date with the clock.**
   `handleSubmit` runs the whole schema for « Enregistrer le brouillon » too,
   and a draft is never refused for how close its pickup is. When a request
   may go live is `publication.ts`'s question: shown on steps 3 and 4,
   enforced on « Publier » only — not even on « Suivant », or a too-soon
   request could never reach the Budget step to be saved. And keep `budgetEuros` seeded `""`: an unset number is a type error
   that aborts Zod before the root `superRefine`, which is how the When step's
   date rules silently never ran. Never `z.coerce.number()` a typed field
   either: every number on `/create` is a `NumericInput` holding text
   (« 45,5 »), which coerce reads as `NaN` — the same type error. Read it with
   the `typedNumber` preprocess (`numeric_input_spec.md` §7).
16. **A listing leaves the server only through `listing-view.ts`.**
   `toListingView` / `viewFor` project by audience — the owner and staff read
   `full`, an approved carrier `vetted` (streets, exact pins), everyone else
   `public` (town, pin rounded to ~1 km, no contacts or notes). Never hand a
   DAL listing, offer or shipment row to a client: `listingsDal.getById` still
   joins the requester's whole `user` row, because the award path reads
   `stripeCustomerId` from it. A new `listings` column is private until it is
   classified, and `listing-view.test.ts` fails until it is
   (`listing_privacy_spec.md`).
17. **A payout has one writer**: `settleDelivery`, on `DELIVERED`, from a
   captured payment. The Stripe webhook records charges and nothing else. A
   payout is payable only while its shipment is `DELIVERED` and its payment
   `captured`; a refund cancels the job's unpaid payouts in the same
   transaction; and every payout status write names the status it moves from
   (`payout_safety_spec.md`). Since 2.69.0 an unresolved goods incident from
   the client or staff **holds** the payout (`DISPUTED`, `withdrawals.dal.ts`)
   and the release sweep (`payout-release.service.ts`) would send it 48 h
   after delivery through Connect — **unreachable since 2.126.1**, no route and
   no schedule (`stripe_connect_removed_spec.md`).
23. **A JS `Date` inside a raw drizzle `sql` template fails on postgres.js**
   (`ERR_INVALID_ARG_TYPE`), and a mocked DAL test cannot see it. Compare
   with a typed operator (`lte(col, date)`) or pass `date.toISOString()` with
   a `::timestamptz` cast — and run a new raw query once on a real database.
18. **A box whose number lives elsewhere keeps its own text**
   (`useNumericText`). Re-deriving the text from the number on every
   keystroke turned « 1.0 » into « 1 »: 1.05 t saved as 15 t, 40.05 € as
   405 €, 12.05 kg as 125 kg.
19. **`published_at`, not `created_at`, is the day a request went live**, and
   every path into a live status stamps it (`createListing`, `saveDraft`,
   `publishScheduled`). A draft or scheduled request is finished through
   `saveDraft` — one transaction, conditional on the row still being `draft`
   or `scheduled` — and published only through the form's Budget step: only
   the browser can re-derive a flexible window from the requester's own clock
   (`draft_requests_spec.md`).
20. **A Better Auth `additionalFields` entry is client-writable unless it says
   `input: false`** — on `sign-up/email` *and* `update-user`. Until 2.63.0
   `isVerified`, `banned`, `stripeAccountId` and `stripeAccountStatus` were
   not, so any account could give itself the « vérifié » badge or point itself
   at a Stripe account. The config lives in `src/lib/auth-user-fields.ts` and
   `auth-user-fields.test.ts` runs it through Better Auth's own parser; a new
   field the server owns must be `input: false` there.
21. **Never compute a live listing's `expires_at` with `expiresAtFor` alone.**
   Go through `resolveExpiresAt(pickupFrom, at, biddingRunsUntil(listing,
   isDirect))` (or `rearmedWindow(…, toWindowEnd)` on a re-board): a flexible
   direct request runs to its window's end, and a path that forgets closes it
   weeks early — exactly the « jusqu'au 8 oct. » the client reported
   (`client_feedback_2026_10_spec.md` §4).
22. **Anything time-driven on production depends on GitHub, not Vercel.**
   Expiry, auto-escalation, scheduled publishing and document checks run only
   when `.github/workflows/scheduled-jobs.yml` reaches `/api/cron/*`. Before
   debugging one of them, look at Admin → Paramètres → « Tâches planifiées »;
   a new cron route must call `cronHealthService.record` after it authorises,
   and add itself to `CRON_JOBS`.
24. **No screen ends on a sentence with nothing to press.** A failed read goes
   through `LoadErrorState` (retry, and a way back) — never red text alone,
   never « nothing here », never a blank form for a record that exists. An
   empty state names where the next thing comes from. A refusal says what to
   do instead. `src/__tests__/no-dead-ends.test.ts` reads the source and fails
   on a failure branch with no retry or a childless `<CenteredEmptyState />`;
   an exception goes in its allowlist **with the reason** (an empty staff
   queue is the goal), and a stale entry fails too.
25. **Never develop against production, and never push to `main`.** Work on
   `dev`; its build gates, migrates the *dev* database and deploys
   dev.expeditop.fr. Launch with a pull request `dev → main`; the production
   build migrates production only after the gate passes (`AGENTS.md` §4a). A
   migration that removes, renames, retypes or tightens something is refused
   at build unless the `.sql` says `-- release:allow-destructive <reason>` —
   ship the add in one launch and the removal in a later one.
26. **A status picks a tone, never a colour.** `tone-info | success | warning |
   danger | neutral` (`src/lib/tone.ts`); no `bg-blue-100`, `text-amber-600` or
   any raw palette step in a component. The `.tone-*` classes are unlayered on
   purpose — inside `@layer utilities` they tie with a `Badge` variant's own
   `text-foreground`. Text on `bg-warning` is `text-warning-foreground`. And no
   gradient avatars, pulsing discs, hover-scale or sparkle icons: they were
   removed in 2.98.0 as the things that made the app look generated.
27. **`messages/*.json` are canonical JSON** (`indent=2`); apply copy as a
   `{lang:{set,delete}}` patch and re-dump, never hand-indent. **No
   non-breaking spaces before « ? ! : ; »**: Testing Library normalises the
   DOM's whitespace and not the matcher's, so a test reading the catalogue
   stops matching what it rendered. Text a service writes for a person
   (notifications, event notes, chat lines) is French.
28. **A picture published on the site comes from the demo seed, never from a
   database with real people in it** (`landing_app_tour_spec.md` §3–4).
29. **A provider's identifier never leaves the server.** A Stripe account,
   customer or transfer id is `returned: false` in `auth-user-fields.ts`, is
   named by no file under `src/features` or `src/components`, and `ok()` drops
   it (`NEVER_SENT`, `src/lib/api-response.ts`). The net is not the
   projection: a service still hands a party as named fields
   (`PARTY_FIELDS`), never a `user` row, and a route answers through `ok()`.
   A screen that links an account at a third party needs the client's word
   and a spec first (`stripe_connect_removed_spec.md` §7).
