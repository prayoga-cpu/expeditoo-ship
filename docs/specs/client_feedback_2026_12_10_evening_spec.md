# Client feedback, WhatsApp, evening of 10 December 2026 (2.123.0)

Five points, passed on by the owner on 11 December as screenshots of the group chat. IDs `K1`–`K5` in the STATUS portal.

| ID | Who, when | In their words | What was wrong | What changes |
|---|---|---|---|---|
| K1 | Evan, 22:35–22:41 | « As a driver… from where I receive my money ? » · « we need to automatize this payment with stripe connect / payout » | Payouts were paid by hand by decision (30 October); a driver had no way to open a Stripe account | `automatic_payouts_spec.md` |
| K2 | Nicolas, 22:47 | « Probleme de positionnement » (the bottom bar over « Retour » and « Suivant » on `/create`, on a tablet) | The action row was pinned above the bar on phones only (`max-sm:`). From 640 to 1023 px it was an ordinary row at the end of the page, and the bar, which comes back on the first scroll up, sat on top of it | §2 |
| K3 | Nicolas, 22:47–22:48 | « Buttons missing for back up to menu (page details of the add when published) » | `MainLayout` hid the bottom bar on any `/listing/…` path, a leftover of the goods-auction page. Below 1024 px there is no sidebar, so the job page had no menu and no way back | §3 |
| K4 | Nicolas, 23:02 | « On iphone 15plus, screen size problem (shipping adress is cut) » | The two ends were a sideways carousel, each card 85 % wide, so the delivery showed as a cut-off edge. That was built on his request of 21 October (§D3, « des cartes qu'on fait défiler »); on the device it reads as a layout fault | §4 |
| K5 | Nicolas, 23:04 | « Message in red below is not necessary » (« Au-dessus du budget du client. C'est autorisé. » under the price) | A warning for something that is allowed | §5 |

## 2. K2 — the action row of `/create`

- The row (`[data-action-bar]`, `JobForm.tsx`) is `sticky` at `bottom: var(--bottom-bar-reserve)` at every width where the
  bottom bar shows: below `lg` (1024 px). It has the page background and a top border there, so the form scrolls under it.
- The compact phone form of the row (arrow for the way back, short draft label, edge-to-edge) stays below `sm` only.
- From `lg` nothing changes: the row under the form.
- This is the standard's « the space reserved for a bar follows that bar at every width where the bar shows »: a fix from
  640 to 1023 px, not a change to the desktop design.
- The guest form (`/demande`) has no bar; its reserve is the safe-area inset, so the row sits at the bottom of the screen.

## 3. K3 — the job page (`/listing/:id`)

- The bottom bar shows on the job page like on every other page of the shell, with the same reserve under `<main>`.
- The identity bar starts with a back arrow (32 px target, `data-testid="job-back"`): « Retour à mes demandes »
  (`/listings/me`) for the job's owner, « Retour aux missions » (`/expedion`) for anyone else. At every width.
- The floating « Faire une offre » button stands on the bar's reserve instead of the screen edge, so the two do not overlap.
- A visitor's frame (`VisitorFrame`) is unchanged: it has no bar and its reserve is the inset.

## 4. K4 — the two ends

- Below `sm` the pickup and the delivery are two cards, one under the other, each whole. No sideways scroll, no hint line
  (`myJobs.detail.swipeHint` is removed).
- From `sm` they are the two columns they were.
- This takes back the carousel of 21 October. The pinned identity bar already carries both towns and the dates.

## 5. K5 — the over-budget note

- The line is removed from the offer form (`SubmitOfferForm`) and from the offer dialog in a conversation
  (`ThreadOfferDialog`); the key `listing.bid.form.overBudget` is removed.
- An offer above the budget is still accepted (gotcha 2: the budget is not a cap). The requester still sees the difference
  on the offer card (« + … » in the warning tone), which is where it informs a choice.

## 6. Test coverage required

- The two ends stack and nothing scrolls sideways; the back link and its target (`JobDetail.test.tsx`).
- Catalogues: no dead key, both languages in step (the existing i18n tests).
- Browser, 390 px and 820 px, light and dark: no horizontal overflow on the job page; the action row above the bar at any
  scroll position; the bar present on the job page.
