# A trip's arrival day — spec

**Source.** Nicolas, 13 December (row V13): « The departure and arrival dates
must be completed in the form ». The owner chose on 2026-12-16: optional, for
trips that span more than a day. Release 2.132.0, migration `0063`. Amends
`carrier_trips_spec.md`.

## 1. Data

`carrier_routes.arrival_offset_days smallint NULL`, checked `0..14`
(`MAX_TRIP_ARRIVAL_DAYS`). It is a number of days after leaving, not a date:
a recurring trip has no date of its own, and an occasional one may list several
departure days. `NULL` says nothing, which is what every existing trip says.

## 2. Rules

- Optional on create; `null` on update clears it.
- **Private to the carrier.** It is not on `carrierMatchSchema`; the public
  carrier projection stays at twelve fields.
- **Nothing matches on it.** The corridor and the calendar still match on the
  departure day (`isOnPath`, `upcomingOccurrences`).

## 3. Screens

- Trip form: a « Arrivée (facultatif) » select — « Non précisée », « Le jour du
  départ », « Le lendemain », « N jours après le départ ».
- Trip card: « Arrivée le lendemain » beside the vehicle facts, only when said.

## 4. Test coverage required

- DTO: absent → undefined; 0 and 2 accepted; −1, 15 and 1.5 refused.
- Browser, 390 px, light and dark: the select in the trip form.
