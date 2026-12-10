# Timing per end — spec (R12, R14, T6; 2.122.0)

The owner's go-ahead of 2026-12-10 on the timing redesign, decided as
suggested. Three sheet rows from the client: the delivery wants its own
« vos dates sont-elles fixes ? » (R12); « date précise » wants several pickup
dates (R14); the offer's delivery wants a calendar (T6).

## 1. Decisions

| Row | Decision |
|---|---|
| R12 | **Built.** Each end answers for itself; a delivery that has not answered follows the pickup. |
| R14 | **Built.** A precise pickup names up to six days, at the same time of day; the carrier proposes one of them. |
| T6 | **Not built, by decision.** See §5. |

## 2. R12 — the delivery's own answer

- `TimingState.dropoffMode?` (`timing.ts`). Absent: the delivery follows
  `mode`, so every state built before this means what it meant.
  `dropoffModeOf`, `switchDropoffMode`. The pickup's toggle no longer drops
  the delivery's answer.
- `resolveTimingWindows` resolves each end by its own mode. A delivery still
  cannot start before the pickup does. Weekdays and times of day are full sets
  on a precise end and narrowed on a flexible one, end by end.
- `listings.dropoff_is_flexible boolean NULL` (`0055`). `NULL` reads as
  `is_flexible`. The form always sends its answer; older rows stay `NULL`.
- `AVAILABILITY_REQUIRES_FLEXIBLE` is decided per end (`listings.dto.ts`); the
  form's `noAllowedDay` likewise.
- **`is_flexible` still means the pickup**, and it is the pickup's flexibility
  that every downstream rule reads: offer slots, the bidding deadline,
  urgency. `dropoff_is_flexible` changes what the request *says* and how the
  form reopens it — nothing books or refuses on it.

## 3. R14 — several precise pickup dates

### 3.1 Shape
`listings.pickup_windows jsonb NULL`: `[{ from, until }]`, ISO instants, two
to `MAX_PICKUP_DATES` (6) of them, in order. `NULL` for the ordinary request.
**`pickup_from` / `pickup_until` are always the envelope** — the first
window's start, the last one's end — so `pickup_asc`, expiry, the board's date
filter and every reader of the pair are unchanged. Instants, not day strings:
an offer's slot is compared as an interval, so nobody has to agree on whose
midnight a day means. `src/lib/pickup-windows.ts` owns the rules.

### 3.2 Validation (`createListingSchema`)
`PICKUP_WINDOWS_REQUIRES_EXACT` on a flexible pickup; `…_TOO_FEW` (one window
is the envelope, sent as none), `…_TOO_MANY`, `…_INVERTED`, `…_UNORDERED`,
`…_OUTSIDE_ENVELOPE` (the set must be framed exactly by the pair).

### 3.3 Offers
`resolveSlots` (`offers.service.ts`) asks each slot to overlap **one of**
`pickupIntervals(listing)`; a day between two named dates is refused with
`PICKUP_OUTSIDE_WINDOW`, the code it always was. `offerablePeriods`
(`offer-slots.ts`) asks the same of `PickupWindow.windows`, so both offer
forms close those days rather than let the server refuse the whole bid.
Nothing changes for a request with one window, or a flexible one.

### 3.4 Time
- **Bidding** runs along the envelope: `biddingRunsUntil` already treats a
  direct precise request whose window is longer than six hours as running to
  its end, so offers are taken until six hours before the **last** date.
- **Publication** is decided on the **first** date, as for a flexible range
  (`publicationProblem`): a set whose first day is too close is refused at
  « Publier » and can be saved as a draft.
- **A re-board that slides the window drops the set** (`rearmedWindow` returns
  `pickupWindows: null`): the days named have passed with the window they
  framed. A re-board that keeps the dates keeps the set.
- **Urgency** reads the first date (`collectBy`), as before: a request whose
  first chance is tomorrow is urgent for the carrier who can take that one.

### 3.5 The form
On « Date précise », under the pickup's date: « Ajouter une autre date
possible » adds a date box with its own way out, up to six with the first.
`pickupDates` orders them and drops repeats and blanks. All dates share the
time of day chosen once. Resuming a draft reads the set back as the first
date and the others (`timingFromListing`).

## 4. What a request says

`useTimingNotes(job)`: « Dates de retrait possibles : 15 déc., 17 déc.,
19 déc. » when several were named, and the pickup's printed window is the
first date's, not the envelope. « Dates flexibles » when both ends are;
« Dates de retrait flexibles » / « Dates de livraison flexibles » when one is.
Both columns are public in `listing-view.ts`: they are dates, as the pair is.

## 5. T6 — why the offer's delivery stays a lead in days

An offer proposes up to twelve pickup slots over four days, and delivery is
one control — same day, J+1, J+2, J+3 — promising 22:00 on the day it names
(`offer_time_slots_spec.md` §3.3). That is what makes a delivery before its
pickup impossible to express, and what lets the requester book **one** thing
at accept: a pickup slot.

A calendar of several delivery dates with time slots means the requester
books a **pair** — a pickup slot and a delivery slot — in the accept dialog,
which is where the card is charged. It needs an `offer_delivery_slots` table,
a second choice in `AcceptPaymentDialog` and in the chat's accept bubble, the
rule that a pair is coherent, and a new write-back to Expedion. That is a
change to the money path, and it was not made on the day of a production
launch. If the client confirms he wants the carrier to propose delivery
*dates* (rather than see the date the lead already implies), it is its own
release with its own spec.

## 6. Test coverage

- `create/__tests__/timing-per-end.test.ts` — both mixed modes, the fold of
  weekdays per end, the toggles, the set of dates, the round trip from a
  saved request.
- `lib/__tests__/pickup-windows.test.ts` — every refusal, the intervals, the
  offer form's gate, the slid window.
- `server/dto/__tests__/listing-timing-per-end.test.ts` — what the API
  accepts and stores.
- `offers.service.test.ts` — a slot between two named dates is refused; one
  on the later date is taken.
- `migrations-journal.test.ts`, `listing-view.test.ts` — the migration is
  registered and both columns are classified.
