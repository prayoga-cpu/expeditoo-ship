# Testing mocks — what is fake and how to finish it

The repo is in **user-testing mode**. Every MVP journey now walks end to end through
the UI, but four things are deliberately mocked because they need infrastructure or
credentials only you can provide.

Every mock is marked in code with the same grep marker:

```bash
grep -rn "TODO(EXPEDITOO-TESTING)" src/ scripts/ .env.local
grep -rn "TODO(EXPEDITOO-TESTING)" ../expedion_encheres/lib ../expedion_encheres/vercel-build.sh
```

**Nothing ships to production while those commands return matches.** 13 markers in
`expeditoo-ship`, 9 in `expedion_encheres` at the time of writing.

---

## 1. Payments — `MOCK_PAYMENTS`

**The client pays at booking, not on delivery** — accepting an offer charges the
card outright (`docs/specs/payment_at_booking_spec.md`). What is mocked is that
charge: rather than guess at your Stripe test setup, `chargeForShipment` writes
the row straight to `captured` with a synthetic `pi_mock_<shipmentId>` intent.
The document is raised against that row immediately, as it is for a real charge
(`docs/specs/invoice_at_payment_spec.md`); delivery then schedules the payout,
computing the commission exactly as the real path does. **The real Stripe code
path is untouched when the flag is off.**

**A synthetic charge never prints as paid.** The document renders the test line
in place of the PAYÉ stamp, decided by the intent id alone — so a tester who
books a job and opens `/profile/invoices` gets a document that says no money
moved, rather than one asserting a debit that never happened.

Two things are *not* mocked and must not be confused with one:

- **An Expedion-origin job charges nobody, flag or no flag.** Its client paid in
  the Expedion app when they accepted the quote, so the row is written
  `source='expedion'`, `captured`, with no PaymentIntent. That is the real
  behaviour of that lane, which is why it is checked *before* the flag.
- **`isMockIntent` decides by id, never by the flag**, so a real `pi_...` stays
  real while the flag is on and a `pi_mock_...` stays recognisable after it is
  turned off.

| What is mocked | Where | What you must do |
|---|---|---|
| Flag helper + synthetic intent prefix | `src/lib/stripe/mock-payments.ts:13` | Delete the file once the real flow lands, then drop its imports from `payments.service.ts` and `listings.service.ts` |
| `chargeForShipment` skips Stripe | `src/server/services/payments.service.ts:130,187` | Nothing to build — the real branch beside it captures the card the requester authorised in the payment dialog (or, with no authorised intent, charges a saved card off-session). Just stop setting the flag. An intent the dialog authorised is real and is captured even while the flag is on |
| The payment dialog takes no card: the quote answers `reason: "mock"` and `authoriseForAccept` refuses with `PAYMENT_NOT_REQUIRED` | `src/server/services/payments.service.ts` (`quoteCharge`, `authoriseForAccept`) | Nothing to build — the dialog shows the card form (saved card, new card, 3-D Secure) as soon as the flag is off. Verified end to end against Stripe test mode on 2026-09-30 (`docs/specs/pay_at_accept_spec.md` §6) |
| `refundForShipment` skips the refund for `pi_mock_` ids | `src/server/services/payments.service.ts:299` | Remove the `isMockIntent` guard. **Purge `pi_mock_` rows from the DB first** — they have no real PaymentIntent to refund |
| The card a direct job needs before going live is not demanded | `src/server/services/listings.service.ts:47` | Remove the early return in `assertPayable`. `/create`'s payment step already collects the card for real, against your Stripe test keys |
| `MOCK_PAYMENTS=true` in the local env | `.env.local:93` | Delete the line. **Never set this flag in production** — the one sanctioned exception is the `seed-beta.yml` job, which sets it for its own process only so the beta awards charge nobody (`docs/specs/beta_seed_spec.md` §3) |

**Purge before you switch it off.** Any `pi_mock_` row is a captured payment
with no money behind it. Left in place, `/carrier/trips` → Effectués reports
earnings that do not exist and a refund on one silently succeeds.

Purging cascades into `invoices`, which is why document numbers are allocated
from `document_sequences` rather than counted: the counter is the high-water
mark and survives the rows it numbered, so a purge cannot make the next document
re-use a number that was already issued.

### Wallet top-ups (2.133.0)

Under `MOCK_PAYMENTS` a card top-up opens no Checkout page: the ledger row is written `completed` with the note `mock`, so
**a local balance has no money behind it**. Paying from the balance is not mocked — it only moves rows — and the receipt
prints PAYÉ for a wallet payment only when the flag is off. `TODO(EXPEDITOO-TESTING)` in `wallet.service.ts`.

## 2. Expedion → Expeditoo escalation bridge

**The bridge is live.** `POST /api/expedion/quotes/:id/paid` calls
`expedionService.markPaid`, which stamps `escalateAfter`, and the Expedion payment
server does call it — `api/confirm-payment.js` in `expedion_encheres` verifies the
Checkout session with Stripe and posts here. Auto-escalation is no longer dead code.

What is still mocked is the *demo data*, not the wiring: a seed script fabricates a
paid quote so you can watch the sweep fire without going through Stripe.

```bash
npx tsx src/scripts/seed-expedion-demo.ts   # idempotent; prints a curl crib sheet
```

| What is mocked | Where | What you must do |
|---|---|---|
| Fake platform shipper `expedion-system@expeditoo.test` owns escalated listings (no credentials, no Better Auth row) | `src/scripts/seed-expedion-demo.ts:47` | Create a real platform-owned shipper account and point `EXPEDION_SYSTEM_USER_ID` at it |
| Fabricated `DEMO-DEVIS-001` quote inserted directly at `status=paid` | `src/scripts/seed-expedion-demo.ts:68` | Real quotes must arrive from the Flutter app via `POST /api/expedion/quotes` and reach `paid` through a payment webhook. **Delete this row before production** |
| `escalateAfter` forced to NOW | `src/scripts/seed-expedion-demo.ts:111` | Only so the demo does not wait. Real quotes get `now + EXPEDION_ESCALATE_AFTER_HOURS` from `markPaid` already — stop seeding the timestamp, nothing to wire |
| `EXPEDION_SYSTEM_USER_ID` → fake shipper | `.env.local:49` | Point at the real platform account |
| `EXPEDION_CATEGORY_ID` → seeded `encheres` category | `.env.local:53` | Confirm the category belongs in production or repoint |
| `EXPEDION_ESCALATE_AFTER_HOURS=0.01` (~36 s) | `.env.local:57` | Restore a real window (48). Note: a literal `0` is **rejected** and silently falls back to 48h |

### Two structural risks that were recorded here — both now fixed

Left in place as a record, because the second one is easy to "fix" a second time and
the first depends on code that looks redundant until you know why it is there:

1. **Duplicate listings on retry — fixed.** `escalateQuote` now looks for an
   existing listing by `externalRef` and adopts it, and tracks `createdListing`
   so the catch **refuses to release the claim** once a listing exists
   (`expedion-escalation.service.ts`, the `if (createdListing)` branch). A stuck
   quote is visible and repairable; a duplicate is not. Do not "simplify" that
   branch into an unconditional release.
2. **Payment → `markPaid` wiring — fixed.** `POST /api/expedion/quotes/:id/paid`
   is the caller, and `expedion_encheres/api/confirm-payment.js` posts to it after
   verifying the Stripe Checkout session.

---

## 3. Expedion Enchères (Flutter) — deployment config

The committed build shipped with **no backend at all**: `vercel-build.sh` passed no
`--dart-define`, so the deployed web app had an empty Airtable PAT, no Expedion API
URL or key, and a payment server pointing at `localhost:4242`. All of it is now
driven by build-time defines with safe defaults.

| What is mocked | Where | What you must do |
|---|---|---|
| Backend config with empty/localhost defaults | `vercel-build.sh:18-31` | In Vercel → Settings → Environment Variables set `EXPEDION_API_BASE_URL`, `EXPEDION_API_KEY`, `AIRTABLE_PAT`, `AIRTABLE_PAT_TRANSPORTEURS`, `PAYMENT_SERVER_URL`, `APP_PUBLIC_URL` |
| Payment server defaults to `http://localhost:4242` | `lib/backend/api_requests/api_calls.dart:18-25` | Deploy `tools/local_payment_server.js` (or a fixed Cloud Function) publicly and set `PAYMENT_SERVER_URL` |
| Stripe redirect origin falls back to `APP_PUBLIC_URL` | `paiement_model.dart:38-47`, `page_validation_devis_widget.dart:1246,1293`, `w_e_b_form_d_dpay_direct_widget.dart:2935` | Set `APP_PUBLIC_URL` to the real origin; verify the success redirect carries `recordId` and lands on `/success` |
| **SECURITY: spoofable mark-paid**, gated behind `ALLOW_UNVERIFIED_MARKPAID` which **defaults to `true`** | `paiement_success_widget.dart:63-97` | Before any real payment: deploy the payment server, build with `--dart-define=ALLOW_UNVERIFIED_MARKPAID=false`, then **delete the fallback branch and the flag entirely**. While true, anyone visiting `/success?recordId=<id>` can mark an unpaid quote paid |
| Best-effort bordereau upload from the express card | `formulaire_demande_de_devis_retrait_aux_encheres_widget.dart:169`, `formulaire_de_devis_par_bordereau_widget.dart:80` | If the file was picked while signed out, Storage may reject the draft path and the attachment is silently dropped. Expose a public storage-path helper in `upload_data.dart` and recompute under the signed-in user's prefix |
| Quote intake still writes to Airtable with an embedded PAT | `api_calls.dart:28` and sibling `CreateAirtable*` calls | **Larger follow-up:** repoint intake onto `/api/expedion/quotes` server-side so the PAT leaves the client bundle. Until then Airtable is a second, unsynchronized store of record |

---

## 4. Solo-carrier self-assignment

Approving a carrier grants the `carrier` **and** `driver` roles and enrols the owner
as a driver in their own fleet (`carrier.service.ts` → `enrolAsOwnDriver`). That pair
is what lets the carrier who wins a job reach `/driver/*` and pass `assignDriver`'s
fleet check, so they can press **Start job** on a `PENDING` shipment and walk it to
delivered.

It is the honest model for a market of owner-drivers, but it is not a fleet feature:
for real multi-driver carriers, replace it with a driver invite flow that grants the
role and the fleet link to the *invitee*, and stop enrolling the owner automatically.
Marked with `TODO(EXPEDITOO-TESTING)` at the helper.

**Legacy carriers:** anyone approved before this change holds neither the driver role
nor a fleet link. Re-approving them backfills it — every write in the helper is
idempotent, so the already-approved branch runs the enrolment and returns.

---

## 5. Photo location stamp — fonts on the host

`shipment-photo` evidence is stamped with its GPS fix **into the pixels** before the
object is stored, so no unstamped copy exists anywhere (`photo-stamp.service.ts`,
`docs/specs/shipment_photos_spec.md`). The band is drawn through librsvg, and librsvg
finds fonts through fontconfig — i.e. through whatever the host happens to provide.

Locally that is the system font stack and the band renders correctly. On a Vercel
build image with no system fonts it renders **without glyphs**: a coloured bar and no
text. Marked with `TODO(EXPEDITOO-TESTING)` at the service.

Finishing it means committing a TTF to the repo and pointing `FONTCONFIG_PATH` at it —
a licensing and bundle-size decision, not a code one. Until then the loss is the
convenience, not the evidence: the database row is unaffected and **every surface
prints the same three lines as text beside the photo**, so a fontless deployment still
shows where and when the photo was taken.

---

## 6. Known gaps left standing (not mocked — just not done)

- **Nothing in the app moves money to a driver.** `COMMISSION_RATE` is 0.1, so a
  delivery writes a payout row for 90 % of the price — real money owed — but
  `executePayout` has no callers, and the carrier's IBAN is neither stored (only its
  last 4 characters are) nor forwarded anywhere. The driver asks for their balance in
  *Mes gains*; an operator approves it, makes the bank transfer by hand outside the
  app, and records its reference (`withdrawals.service.ts`). The balance counts only
  delivered jobs whose payment is still captured (`docs/specs/payout_safety_spec.md`).
  The earnings view at `/carrier/trips` → Effectués shows each delivery's net. How
  drivers will be paid for real — Expeditoo's own bank transfer, or a licensed
  provider such as Stripe — waits on the client's legal model.
- **No realtime shipment data.** Only the notification bell is pushed over Ably; the
  shipment-data path (`publishDataUpdate` server-side, the `data:update` handler
  client-side) exists on both ends but was never connected, and shipment queries have
  `refetchOnWindowFocus: false` with a 60 s `staleTime`.
- **No push channel to the Flutter app at all** — no Ably/FCM/WebSocket dependency.
  The buyer's tracking screen updates only on pull-to-refresh.
- **v1 vocabulary survives** in ~50 files (`seller`/`buyer`/`transporter` identifiers).
  The live paths that mattered are fixed; the rest is cosmetic debt.
- **Existing users may hold zero roles** — anyone who signed up while the `'buyer'`
  enum bug was live got no role at all. Consider a one-off backfill inserting
  `shipper` for role-less users.

---

## How to run the demo flows

### Shipper → carrier → delivery → money

```bash
# .env.local already has MOCK_PAYMENTS=true
pnpm dev
```

1. Sign up (email signup works now — it inserted the invalid `'buyer'` role before).
2. Post a transport job through the 4-step form → it appears on the board and in
   **My jobs** (`/listings/me`).
3. In a second browser, sign up as another user, then grant the carrier role. Either
   approve a carrier application at `/admin/applications` (the screen hits the real
   `carrier-applications` routes now), or insert the role directly for speed.
4. As the carrier, open the job → the bid form is mounted on the job detail page.
5. As the shipper, accept the offer → the payment is recorded as taken with a
   `pi_mock_` intent (nothing is charged) and a shipment is created.
6. Assign a driver, then walk `ASSIGNED → PICKED_UP → IN_TRANSIT → DELIVERED` in
   `/driver/shipments/[id]`, finishing with the proof-of-delivery upload.
7. Delivery takes no further money — the mock payment was taken at step 5 — and
   writes the driver's payout row at the configured rate: a 10 % commission, so 90 %
   of the price is owed and shows in *Mes gains* once the job is delivered.
8. Both sides can review from the delivery detail page.

### Expedion escalation

```bash
npx tsx src/scripts/seed-expedion-demo.ts     # creates a paid DEMO quote, due now
# the script prints the exact curl commands for:
#   - triggering /api/cron/expedion-escalate  (CRON_SECRET)
#   - manual force-escalation                 (EXPEDION_ADMIN_API_KEY)
#   - reading the quote's event feed
```

The escalated quote becomes an open listing carriers can bid on, and shipment status
changes write back onto the quote row.
