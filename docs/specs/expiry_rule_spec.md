# Expiry rule: a job with offers waits for its choice

Decision of 2026-12-10 on P1 = X2 and B9 (STATUS.md §2). Supersedes nothing in
`publication_timing_spec.md`: when bidding closes is unchanged.

## 1. The problem

`expires_at` is the bidding deadline (pickup − 6 h, or 30 minutes after a late
publication). The expiry sweep closed every open job past it, pending offers
included. A requester sent three offers at 09:00 for a 15:00 pickup lost all
three at 09:00 sharp; a same-day job with a set hour had 30 minutes for a
driver to bid **and** for the requester to answer (B9).

## 2. The rule

| State of an `open` job past `expires_at` | Sweep |
|---|---|
| no pending offer | `expired`, as before |
| a pending offer, `pickup_until` still ahead | **left `open`** |
| a pending offer, `pickup_until` passed | `expired`; its offers expire with it |

- **Bidding stays closed.** `expires_at` is not moved: the board filters on it
  and `submitOffer` answers `LISTING_EXPIRED`. Only the choice stays open.
- **Nothing new awards.** `acceptOffer` already reads `status = 'open'` and no
  date; a slot that has ended is still refused (`SLOT_IN_PAST`), and a slot
  under way books from now.
- Declining or withdrawing the last pending offer puts the job back in the
  first row: the next sweep (≤ 15 min) expires it.
- Both inlets. On an escalated job the offers stay in `/admin/awards`.
- B9 is answered by this, not by a longer window: the 30 minutes is the time
  to **bid**; the time to **choose** now runs to the end of the pickup window.

## 3. Code

- `listingsDal.findExpired(now)`: `open AND expires_at < now AND (pickup_until
  <= now OR NOT EXISTS pending offer)`.
- `listingsDal.findAwaitingChoice(now)`: `open AND expires_at < now AND
  pickup_until > now AND EXISTS pending offer`.
- `listingsService.expireDueListings` calls `remindOfPendingChoice` first: one
  French notification per direct job (`listing_awaiting_choice`, deduplicated
  by `notificationsService.createOncePerListing`), naming the hour the choice
  runs out. A failed notification never stops the sweep.
- Display: `awaitsChoice(job)` (`listing/statusTone.ts`) — open, past the
  deadline, `offersCount > 0`, `pickupUntil` ahead. `displayStatus` keeps such
  a job « Ouverte » and the job page and « Mes demandes » add the badge
  « Offres closes · à choisir ». A caller that passes neither field reads
  « Expirée » as before.

## 4. Not in this change

- Writing an expiry back to Expedion (P1's second half) — needs the quote-side
  status the client has not named.
- R12, R14, T6 (several pickup dates, a delivery calendar): one timing
  redesign, spec first.

## 5. Test coverage required

- Sweep: reminds once per waiting direct job, never for an escalated one; a
  reminder that throws does not stop the expiry of other jobs.
- `awaitsChoice` / `displayStatus`: the four combinations of §2 plus a caller
  without the new fields.
- The two queries run once on a real database (gotcha 23).
