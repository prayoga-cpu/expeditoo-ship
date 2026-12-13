# The client's 22 questions, answered from the project (2026-12-13)

On 10 December a message of 22 points was drafted for the client. On
13 December each point was researched in the portal, the client's sheet, the
production tickets and the code. Eight needed no answer from him, and the
research found six defects on the way. This spec is what was built from it.
Plan: `docs/plans/plan_client_answers_2026_12_13.md`.

## 1. What was decided without the client

| Question | Decision | Where |
|---|---|---|
| Trips with several stops | « Trajet » in his sheet always means the **carrier's** declared trip. Built for `carrier_routes`, not for requests. | §3 |
| « L'image est à revoir » / sign-in photo | One photo: the string-label picture (`hero.webp`) used by « Nos engagements » and the sign-in page. | §4 |
| Photos on the home card; delivery on an offer | Stay as decided on 10 December (C7, T6). | portal |
| 5–30 kg shown as 100 kg | Fixed in 2.91.0. Closed. | — |
| Same-day request | Was the default pickup of 6 December; §2.3 removes the last silent move to tomorrow. | §2.3 |
| Access-code error | Predates the 6-digit code. §2.2 closes the one way a code could still be lost. | §2.2 |

Still the client's: size scale (proposed, not applied — it relabels every live
request and every trip's capacity), extra sections at carrier sign-up, where
the status categories live, « N'importe quand », and which changes the admin
history records.

## 2. Defects

### 2.1 A tap on a conversation did nothing
`SwipeableItem` marked a gesture as a drag after 5 px of sideways movement and
then swallowed the click. A thumb drifts more than that. **Rule:** only a
gesture already decided horizontal (more than 10 px, and more sideways than
vertical) moves the row or cancels the click.

### 2.2 A failed mail cost the working code
`sendVerificationEmail` replaced the stored code before the mail left. If the
send failed, the code in the person's inbox was dead and no new one arrived.
**Rule:** the previous code row is read first and written back when the send
throws; an expired row is not restored. The caller still learns the send
failed (`false`), and the resend screen shows it.

### 2.3 « Date précise » pushed a same-day delivery to tomorrow
`switchTimingMode` moved any delivery that fell before the pickup to the next
day. **Rule (`dropoffNotBefore`):** an earlier day comes up to the pickup's
day; an hour behind the pickup's becomes « N'importe quand » that day (the
resolver starts it after the pickup); only an evening pickup moves the
delivery to the next day. No clock is read (gotcha 15 untouched).

### 2.4 A chat offer for today kept a period that was over
`ThreadOfferSlotField` offered all three periods whatever the hour, and the
service refused the offer whole (`SLOT_IN_PAST`). **Rule:** the field asks
`offerablePeriods`, the service's own question; a closed period is disabled, a
day with none left is closed in the calendar, and a chosen period that is over
moves to the first open one.

### 2.5 The applicant could not read their « À propos » again
The form always opened with an empty box, so saving anything else looked like
it had lost the text (it had not: an empty box sends nothing). **Rule:** the
form opens on the saved text and the read-only summary shows it. It is still
shown to nobody else.

### 2.6 Foreign formats on a driver's file (item 20)
Refusing nothing new, because no two registries agree on a length:
- a company number of 13 or 15 digits shows « Vous avez saisi N chiffres ; un
  SIRET en compte 14 » under the field (`siretNearMiss`);
- a phone typed in national format shows what will be stored and how to give
  another country (`readsAsFrenchNational`). A Belgian « 0470 12 34 56 » has
  the shape of a French number; only the person knows which it is.

### 2.7 One person, one name in messages (item 17)
The inbox row and the bubbles lead with the pseudo; the thread header led with
the full name. The header now leads with the pseudo too and keeps the full
name beside it, muted (staff need it).

### 2.8 A new message pulled the reader to the bottom; the pill never showed
Reproduced in Chromium at 390 and 1280 px. The message list is as tall as its
messages; the shell's `<main>` is what scrolls (gotcha 14). The component read
the list's own scroll position, which is always « at the bottom », so every
incoming message scrolled the reader down, and the pill, pinned `absolute` to
the bottom of a 2,000 px thread, sat off screen. **Rule:** the position is read
from the element that really scrolls (the list when it is height-bound, else
the closest `<main>`), `<main>`'s scroll is listened to, and the pill is
`sticky` above the composer. It lost its pulsing dot (gotcha 26) and has a
name when it is only an arrow.

## 3. A trajet with stops

`carrier_routes` gains `waypoints jsonb not null default '[]'` (`0057`): up to
three stops in order (`MAX_PATH_POINTS - 2`, the cap the board's own « étapes »
have), each `{ label, lat, lng }`. A stop is picked from the place search, so
it always has a pin. Recurrence, dates, capacity and discoverability are
unchanged.

- **Matching.** A job is on the trajet when its pickup and its dropoff are both
  near the path origin → stops → destination, in that order. `isOnPath` already
  walks a polyline; the trajet's own points are passed as its vertices. The SQL
  prefilter's bounding box takes every point, since it may narrow and never
  decide (`carriers_on_route_spec.md`).
- **Board filter.** « Voir les demandes » on a trajet with stops sends the same
  query as before plus the board's own `via` / `viaLabels`; without stops
  nothing changes.
- **What the requester sees** is unchanged: the two end cities. Stops are not
  part of the nine public fields.
- **Validation.** 0–3 stops; a stop needs a name and a pin; a stop within
  ~100 m of an end, or of the stop before it, is refused (`WAYPOINT_DUPLICATE`).
- **Prefilter.** A trajet with stops skips the bounding box and is decided by
  `matchRoute`.

## 4. The photo — not done

`hero.webp` (« Nos engagements » and the sign-in page) is to be replaced by one
picture of a parcel changing hands with no face in frame. The owner widened the
rule on 13 December from CC0 only to a free licence that allows commercial use
(Unsplash, Pexels). Neither site answers an automated search, and the open
catalogue returned nothing usable, so the picture has to be chosen by a person:
save it as `public/images/landing/hero.webp` (1600 px wide or more) and add its
author and link to `public/images/landing/CREDITS.md`.

## 5. Test coverage required

- `swipeable-item.test.tsx`: a 7 px drift still opens; a real swipe does not.
- `auth.service.test.ts`: the code is restored when the send throws, not otherwise.
- `timing.test.ts`: same-day delivery kept; evening pickup → next day.
- `ThreadOfferSlotField.test.tsx`: the morning is closed at 15:00 and the choice moves.
- `french-identifiers.test.ts`: both hints.
- Trajet stops: DTO bounds and duplicates, the matcher with and without stops,
  the form round trip.
