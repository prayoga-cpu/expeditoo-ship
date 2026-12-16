# Fixed price, no negotiation — spec

**Source.** Nicolas, 13 December (row V25): « when a customer wants to set a
price (no negotiation possible)… ». The owner decided on 2026-12-16 to build it.
Release 2.132.0, migration `0064`.

## 1. What it is

A requester may mark a **direct** request as fixed price. The budget is then
the price: a transporter offers at it or does not offer, and nobody sends a
counter-price. Everything else about the request is unchanged.

**What it is not.** It is not an instant booking and it charges nothing at
publication. The requester still chooses one transporter among those who took
the price, and pays in the accept dialog — `offersService.acceptOffer` stays
the one money path (CLAUDE.md gotchas 3 and 4). `takeJob` on a direct request
still answers `TAKE_NOT_AVAILABLE`.

## 2. Data and form

- `listings.is_fixed_price boolean NOT NULL DEFAULT false` (`0064`). Every
  existing request is negotiable.
- `createListingSchema.isFixedPrice` — optional boolean; absent means `false`.
  `toColumns` always writes it, so finishing a draft can switch it off
  (gotcha 19).
- Public in `listing-view.ts`: a transporter must see it before offering.
- `/create`, step « Budget »: one toggle under the budget box, « Prix fixe,
  sans négociation ». A resumed draft or a copy keeps its answer
  (`from-listing.ts`).
- Escalated jobs never carry it: their listing is minted by the escalation
  service, which does not read the field.

## 3. Rules (server)

| Call | On a fixed-price request |
|---|---|
| `submitOffer` with `priceCents !== budgetCents` | `PRICE_FIXED`, 422 |
| `submitOffer` at the budget | accepted, as any offer |
| `counterOffer` | `PRICE_FIXED`, 409 |
| A chat offer on the job lane | goes through `submitOffer`, same rule |
| `acceptOffer`, slots, vehicle fit, expiry | unchanged |

A standalone chat quote (a thread with no open job) is not an offer on the
request and is not concerned.

## 4. Screens

- Offer form and the chat offer dialog: the price box shows the budget,
  read-only, with « Prix fixé par le client : il ne se négocie pas. » The sent
  price is the budget whatever the box held.
- Job page: the figure is labelled « Prix fixe » instead of « Budget », and the
  requester has no « Contre-proposition » button.
- Board card (detailed view): « Prix fixe » under the figure.

## 5. Edge cases

- Switching a live request between modes goes through unpublish → draft → the
  form, the one publish path; offers already received keep their price.
- A budget changed on a draft changes the fixed price with it; there is no
  second figure.

## 6. Test coverage required

- `submitOffer`: below the budget → `PRICE_FIXED`; at the budget → created.
- `counterOffer` → `PRICE_FIXED`.
- `listing-view.test.ts` classifies the column (public).
- Browser, 390 px, light and dark: the toggle on « Budget », the locked price
  on the offer form.
