# Stripe Connect taken off the site (2.126.1)

**Source.** Nicolas, WhatsApp, 13 December 2026, 16:45, after a missed call at 16:36: « Please take out direct stripe connect
informations on website because i wil be hacked. i've already been one. » Passed on by the owner the same day: « handle it,
push to dev then merge to main ».

## 1. What « Stripe Connect on the website » was

One lane, built in 2.123.0 on his own request of 10 December (`automatic_payouts_spec.md`, STATUS K1):

| Door | What it did |
|---|---|
| « Virement automatique » card on « Mes gains » (`AutoPayoutCard`) | Sent an approved carrier to Stripe's onboarding, then to their Stripe dashboard |
| `POST /api/stripe/connect`, `GET …/dashboard`, `…/refresh`, `…/return` | Opened the Stripe account, minted the links, received the driver back |
| `GET /api/users/me/stripe-status` | Answered the caller's **Stripe account id** and its status. Used by no screen |
| `GET /api/cron/release-payouts`, hourly from `scheduled-jobs.yml` | Sent real transfers from the platform's Stripe balance to drivers' accounts |

Card payments are a different thing and are untouched: the accept dialog, saved cards, refunds, the webhook and the admin
« Paiements Stripe » check all stay.

## 2. What is removed

All four doors: the card with its hooks, API methods and labels; the five routes; the cron route, its three lines in
`scheduled-jobs.yml`, its entry in `CRON_JOBS` and its two admin labels. `GET /api/carrier/withdrawals` no longer carries
`autoPayout` / `autoPayoutHoldHours`, and the footnote on « Mes gains » no longer mentions an automatic transfer.

## 3. What is kept, and why

- `payoutReleaseService`, `stripeService.createConnectAccount` / `createAccountLink` / `createDashboardLink`, their tests and
  `user.stripe_account_id` / `stripe_account_status`: unreachable, and no migration is needed to stop. Removing a column is a
  destructive migration and belongs to a later launch, if ever.
- The `account.updated` webhook branch: it only records what Stripe says about an account that already exists.

## 4. What a driver gets instead

The manual lane, unchanged: a withdrawal request, approved and paid by an operator by hand (`payout_safety_spec.md`). A driver
who had opened a Stripe account keeps it at Stripe; this site no longer reads it, links to it or pays into it. A payout that
was `scheduled` stays in their balance and is claimed by their next withdrawal request.

## 5. What this does not do

It does not secure the Stripe account itself. That is on Stripe's side: two-step authentication on every team member, a
review of the team list, and rolling the API keys if a password may have leaked (STATUS → Operator to-do).

## 6. Test coverage

`src/__tests__/stripe-connect-removed.test.ts` fails if a door comes back (the paths, the schedule, the labels).
`WithdrawalPanel.test.tsx`: no Stripe card or word for an approved, a suspended or a new carrier.
`withdrawals.service.test.ts`: the balance carries no Stripe state.

## 7. Provider identifiers stay on the server (2.126.2)

The owner asked, the same day, that nothing sensitive of this kind be exposed again.

1. `stripeAccountId` and `stripeAccountStatus` are `input: false` **and** `returned: false` in `USER_ADDITIONAL_FIELDS`. A new
   additional field whose name reads stripe, iban, bic, secret, token, password or customer must be `returned: false`.
2. No file under `src/features` or `src/components` names `stripeAccountId`, `stripeCustomerId`, `stripeAccountStatus`,
   `stripeTransferId` or an `acct_` literal. `stripePaymentIntentId` is allowed: the accept dialog and the staff payments
   table need it, and it grants nothing without the secret key.
3. `ok()` removes the `NEVER_SENT` keys from plain objects and arrays at any depth. `Date` and class instances pass
   untouched. This is a net, not the projection: services still answer with named fields.
4. A carrier reading their own offer gets `PARTY_FIELDS` of their account, and their vehicle unchanged.
5. A screen or route that creates, links or displays an account at a third-party provider is not built without the client's
   word and this spec changed first.

Not covered: handlers that answer with `NextResponse.json` directly; the Stripe account's own security (2FA, team, keys),
which only its owner can do.

Tests: `src/lib/__tests__/auth-user-fields.test.ts`, `src/lib/__tests__/api-response-secrets.test.ts`,
`src/__tests__/stripe-connect-removed.test.ts`.
