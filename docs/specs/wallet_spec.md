# Wallet — spec

**Source.** Nicolas, 13 December (row V9): « Add a field amount to add to a
wallet payment by bank transfer or credit card ». On 14 December the owner
agreed it should wait for the lawyer; on 16 December he decided to build it
without waiting (« build without lawyer »). Release 2.133.0, migration `0065`.

**The risk the owner accepted.** A balance is client money held by the
platform. In France that is ordinarily a regulated activity (a payment or
e-money service). The code below keeps the exposure small — low ceilings, no
transfer between accounts, no cash-out — but it does not make the question go
away. The lawyer's answer is still owed (STATUS → Operator to-do).

## 1. What it is

A requester keeps a balance in euros, adds to it by card or by bank transfer,
and may pay a direct request from it in the accept dialog. A refund of such a
payment goes back to the balance.

**What it is not.** No transfer to another account, no payout to a driver from
it, no interest, no cash-out button. A balance left unused is given back by
hand, on request to support.

## 2. Data and limits

`wallet_transactions` is a ledger. The balance is the sum of its `completed`
rows and is stored nowhere else.

| kind | sign | written by |
|---|---|---|
| `topup` | + | a card top-up (Stripe), or a bank transfer finance confirmed |
| `payment` | − | paying an award from the balance |
| `refund` | + | that award cancelled or the transporter withdrawn |

Limits (`src/lib/wallet.ts`): a top-up is 10 € to 5 000 €; the balance may not
pass 10 000 €; at most 3 bank transfers open at once per account.

Foreign keys are `RESTRICT`: a ledger must not vanish with a row.
`payments.source` gains `'wallet'`.

## 3. Topping up

### 3.1 By card
`POST /api/wallet/topups {amountCents, method:"card"}` inserts a `pending` row
and opens a Stripe Checkout session for that amount; the answer is its URL.
Nothing is credited until Stripe says the money arrived, and two things may
say so, each crediting at most once (`settle` is a compare-and-set out of
`pending`):

- the webhook: `payment_intent.succeeded` whose metadata says
  `purpose: wallet_topup` — checked against the row's owner, amount and
  currency before anything is credited;
- the return page: `POST /api/wallet/topups/:id/confirm`, which asks Stripe
  for the session. The address bar is never believed.

Under `MOCK_PAYMENTS` there is no Checkout page: the row is written
`completed` with the note `mock`.

### 3.2 By bank transfer
Offered only when `WALLET_BANK_HOLDER`, `WALLET_BANK_IBAN` and
`WALLET_BANK_BIC` are all set. The row is `pending` and carries a reference
(« PF-XXXXXXXX », no look-alike characters) the person writes on the transfer.
**Only a person credits it**: admin or finance presses « Reçu » on
Admin → Retraits once the money is on the statement
(`POST /api/admin/wallet/transfers/:id {received}`). The owner may cancel a
transfer they have not sent.

## 4. Paying from the balance

- The payment quote (`GET /api/offers/:id/payment`) carries
  `walletBalanceCents` for the requester only.
- The accept dialog on the job page offers « Payer avec mon portefeuille »
  when the balance covers the **whole** total (price plus platform fee). A
  balance never pays part of a job. A short balance says so and links to the
  wallet page.
- `POST /api/offers/:id/accept {payWith:"wallet"}`. `acceptOffer` refuses
  before the award unless the job is direct and the caller is its requester
  (`WALLET_NOT_AVAILABLE`), and unless the balance covers it
  (`WALLET_INSUFFICIENT`, 402).
- `chargeForShipment` then writes, in one transaction behind the account's
  advisory lock: the `payments` row (`source: wallet`, `captured`) and the
  ledger debit. The lock is what stops two accepts spending one balance.
- The receipt is raised as for any payment this platform took.
- Not offered in chat bubbles: their accept call does not carry `payWith`.

## 5. Refunds

`refundForJob` on a `wallet` payment credits the balance (`refund` row, price
plus fee) and marks the payment refunded; the credit note follows as usual.
The unique index on (payment, kind) makes a retried cancellation credit once.
`POST /api/admin/refunds` does not refund a wallet payment (it has no Stripe
intent); cancel the job instead.

## 6. Screens

- `/profile/wallet` (« Mon portefeuille », linked from the profile): balance,
  the top-up form, awaited transfers with the bank details and reference, the
  history. Phone standard: 16 px inputs, 12 px card padding.
- Admin → Retraits: « Virements vers les portefeuilles », shown only while a
  transfer waits.

## 7. Errors

`TOPUP_AMOUNT_OUT_OF_RANGE` 422 · `WALLET_BALANCE_LIMIT` 422 ·
`BANK_TRANSFER_UNAVAILABLE` 409 · `TOO_MANY_PENDING_TRANSFERS` 409 ·
`TOPUP_NOT_FOUND` 404 · `TOPUP_ALREADY_SETTLED` 409 · `FORBIDDEN` 403
(`WalletError`, registered in `handleError`) · `WALLET_INSUFFICIENT` 402 ·
`WALLET_NOT_AVAILABLE` 409.

## 8. Test coverage required

- Service: limits; card top-up pending until Stripe confirms; the confirm and
  the webhook credit only a matching, paid amount; a bank transfer is credited
  by finance only, once; the owner's view carries no Stripe id.
- On a real database: top-up, pay an award from the balance, cancel it and
  see the balance restored; a short balance refused with the job still open.
- Browser, 390 px, light and dark: the wallet page, the dialog's wallet row.
