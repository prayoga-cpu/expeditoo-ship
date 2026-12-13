# Automatic payouts to drivers (2.123.0)

> **Withdrawn in 2.126.1 (2026-12-13).** The client asked for Stripe Connect to be taken off the site. Nothing below is
> reachable any more: see `stripe_connect_removed_spec.md`. Kept as the record of what was built.

**Source.** Evan, WhatsApp, 10 December 2026, 22:35–22:41: « As a driver, if I want to get my incomes, from where I receive my
money ? », a screenshot of « Mes gains » (2,97 € from 2 deliveries, under the 20 € minimum, « a withdrawal is a request an
operator approves and transfers by hand »), then « we need to automatize this payment with stripe connect / payout ».
STATUS row **K1**.

**What this reverses.** The decision of 30 October (`client_feedback_2026_10_29_spec.md` §0 R): payouts stay request → approve →
paid by hand until the lawyer clears Stripe Connect, and `release-payouts` has no route and no schedule. The transfer code was
kept and tested; the route, its registry entry, its schedule and every way for a driver to open a Stripe account had been
removed. The client now asks for the automation in his own words. **Nothing in this release says the lawyer answered**: that
is the owner's check before the launch to `main` (§6).

## 1. The two lanes

| | Automatic transfer | Withdrawal request |
|---|---|---|
| Who | A driver whose Stripe account is `active` | Everyone |
| What | Payouts of jobs paid **here** (`payments.source = 'stripe'`, a real intent) | Any payable payout, including jobs Expedion took the money for |
| When | 48 h after delivery (`PAYOUT_HOLD_HOURS`, `src/lib/payout-hold.ts`), hourly sweep | When the driver asks, from 20 € |
| How | `stripe.transfers.create` to the driver's account; Stripe pays their bank | An operator approves, transfers by hand, records the reference |
| Bank details | Held by Stripe only | The RIB in the KYC file |

The lanes share one balance. A payout is claimed by whichever lane reaches it first (`claimForRelease` and `claimPayouts` are
both conditional on `scheduled` with no `withdrawalId`), so it is never paid twice. An escalated job's payout cannot be sent
by the automatic lane: its money was taken in Expedion, and the commission split on those jobs is still undecided
(`ROADMAP.md` §10). It stays a request.

## 2. Opening the Stripe account

- `POST /api/stripe/connect` → `stripeService.createConnectAccount` then `createAccountLink`; the browser goes to the URL.
- **Only an approved carrier may open one**: `CARRIER_NOT_APPROVED` (403) for anyone whose `carriers.status` is not
  `approved`, checked in the service before `accounts.create`. An account that already exists is returned whatever the
  status has become, so its owner can still finish or reach it. The route itself takes any session; before this rule any
  signed-in account could open an Express account in the platform's name.
- The account is the Express account the code already created (same capabilities as before; one such account is active in
  production).
- Stripe sends the driver back to `GET /api/stripe/connect/return`, which reads the account (`checkAccountStatus`) and
  redirects to `/carrier/withdrawals?stripe=return`. A link that expired goes through `…/refresh`; a failure lands on
  `/carrier/withdrawals?stripe=error`. Both used to land on `/profile`, which stopped reading the parameter in 2.60.0.
- `user.stripe_account_status` is `pending` at creation, then `active` when Stripe reports charges and payouts enabled,
  else `restricted` (webhook `account.updated`, and the return check).
- The balance payload (`GET /api/carrier/withdrawals`) carries `autoPayout`: `off` (no account), `pending` (an account that
  is not `active`), `active`; and `autoPayoutHoldHours`. Read through `withdrawalsDal.payoutAccountOf`.

## 3. The release

Unchanged from `client_feedback_2026_10_29_spec.md` §N3 and §N4, and switched back on:

- `GET /api/cron/release-payouts`: `isAuthorisedCron`, `payoutReleaseService.releaseDue()`, then
  `cronHealthService.record("release-payouts", …)`. Answers `{ released, skipped, failed }`.
- `{ job: "release-payouts", everyMinutes: 60 }` in `CRON_JOBS`; `20 * * * *` in `scheduled-jobs.yml`, and the job can be run
  by hand from the workflow (production or dev).
- A refused transfer puts the payout back in the balance (`releaseClaim`) and the sweep still records a success: it is
  tried again an hour later. Only a failure of the sweep itself turns the card red.
- Releasable, as before: delivered at least 48 h ago, payment captured here with a real intent (never `pi_mock_`), no
  withdrawal claim, no unresolved goods incident from the client or staff, and the driver's account `active`.

## 4. The earnings screen (`/carrier/withdrawals`)

`AutoPayoutCard`, under the balance card, and under the empty state before a first delivery:

| State | Shown | Button |
|---|---|---|
| `off`, carrier approved | what it is, the 48 h, no minimum, no request | « Activer le virement automatique » → onboarding |
| `off`, not approved | nothing | — |
| `pending` | badge « À terminer », earnings stay in the balance meanwhile | « Terminer l'activation » → onboarding |
| `active` | badge « Actif », the 48 h and the hold on a reported problem | « Gérer mon compte de paiement » → Stripe's dashboard |

- Both buttons navigate in the same tab (a tab opened after an awaited request is blocked on iOS).
- On return, one toast says where the activation stands, and the `stripe` parameter is removed from the URL.
- The balance card's footnote says which lane applies. With the automatic transfer on, it says the balance includes
  deliveries waiting for their transfer, and that the rest is withdrawn on request.
- The withdrawal request, its 20 € minimum and its history are unchanged.
- Refusals: `CARRIER_NOT_APPROVED`, `STRIPE_ACCOUNT_NOT_READY`, and a generic line for anything Stripe refuses.

## 5. Not in this release

- No change to who is charged, to the commission (10 %), to refunds, or to the incident hold.
- No automatic lane for Expedion-origin jobs (§1).
- The account still requests the card-payments capability beside transfers, as it always did. A transfers-only account would
  ask a driver for less; that changes what `active` means and is left for a release that can be tried against Stripe's test
  onboarding.
- « Paiements rapides » stays off the home page (A4): 48 h plus Stripe's own payout delay is not a speed to advertise.
- The public terms and privacy pages are not touched here; `/privacy` names Stripe for clients' card payments only (see §6).

## 6. Before the launch to `main` — the owner's list

`dev` cannot move money: the schedule runs from `main` against production only. Launching this release is the switch.

1. The lawyer's answer on paying drivers through Stripe Connect, or the client's written choice to go without it.
2. Stripe Dashboard (live): Connect enabled, Express accounts for France, platform profile complete.
3. `/privacy`: name Stripe as the processor of drivers' bank details too.
4. After the launch: one driver activates, delivers a small direct job, and 48 h later Admin → Paramètres → « Tâches
   planifiées » shows « Virements automatiques » green and the payout reads paid. Watch that first transfer in Stripe.
5. Production already holds one `active` Connect account (counted on 15 October). Its owner's delivered, card-paid payouts
   older than 48 h are sent at the first run. Check whose account it is first.

## 7. Test coverage required

- `createConnectAccount` refuses a non-approved carrier and calls Stripe not at all; still creates, reuses, and translates
  Stripe's refusals (`stripe-connect-error.test.ts`).
- `getBalance` maps the account to `off | pending | active` (`withdrawals.service.test.ts`).
- The return route lands on `/carrier/withdrawals` on both origins (`return-origin.test.ts`).
- The panel: the card per state, hidden for a non-approved carrier, present on the empty state, kept after a suspension,
  each button calling its own action, every key resolving in both languages (`WithdrawalPanel.test.tsx`).
- The release itself is already covered (`payout-release.service.test.ts`); the registry test covers the new job
  (`cron-health.service.test.ts`).
