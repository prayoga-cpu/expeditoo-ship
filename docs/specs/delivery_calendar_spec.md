# A calendar of pickups and deliveries on « Suivi »

Status: built in 2.125.0 (2026-12-12). Portal row `M2`.

## 1. What was asked

Nicolas, WhatsApp, 12 December 01:06: « Possible to have a calendar about
reservation/appointment dates? »

Read as: the dates that are **booked**. A booking exists once an offer is
accepted, and that is a shipment, with the pickup and delivery the award
fixed. The calendar shows those. It does not show a request's wished window
or an offer's proposed slots, which are not appointments yet. If Nicolas meant
those as well, that is a second layer on the same grid (question for him).

## 2. Data

`GET /api/shipments/calendar?from=&to=` (session required), through
`shipmentService.getCalendar` and `shipmentsDal.getForUserBetween`.

- The caller's own runs, in any seat (requester, carrier, driver), with a
  planned or actual pickup or delivery inside the range. Cancelled runs are
  left out. At most 300.
- `from` < `to`, at most 62 days apart (`VALIDATION_ERROR` otherwise).
- Nine fields per run, pinned by a test: `id`, `status`, `role`, `reference`,
  `title`, `pickupTown`, `dropoffTown`, `pickupAt`, `deliveryAt`. **No price,
  no address, no counterpart**: the same payload is safe for the `driver`
  role, which never reads prices.
- `pickupAt` is when it was collected once it has been (`picked_up_at`),
  else when it is planned; `deliveryAt` likewise.
- The date comparisons are typed operators, never a `Date` in a raw `sql`
  template (gotcha 23).

## 3. Screen

« Suivi » (`/deliveries`) gains a third tab, **Calendrier**, beside « Actives »
and « Historique ». It serves requesters and carriers alike, as the page does.

- A month grid, Monday first, whole weeks; previous, next, « Aujourd'hui ».
- A day carries one dot when something is collected that day and one when
  something is delivered; the chosen day is filled.
- Under the grid, the chosen day's appointments in time order: « Enlèvement ·
  09:00 » or « Livraison · 18:00 », the job's title, « Lyon → Paris · Réf.
  100042 », linking to the run. A step already done says « (fait) ».
- A free day says so and offers « Demander un transport ».
- A failed read goes through `LoadErrorState` with a retry.
- Days are the reader's own timezone, as every other date in the app.
- Phone: cells are 48 px tall, the grid fits 360 px, list rows follow the
  mobile density standard.

Not built: the calendar for the `driver` shell (`/driver/shipments`), an
admin-wide calendar, and export to a phone's calendar (`.ics`).

## 4. Test coverage required

- Pure: whole weeks from Monday; pickup and delivery on their own days; a day
  ordered by time across runs; done steps; missing or unreadable dates.
- Service: the seat the caller holds; actual time over planned; exactly nine
  fields.
- Component: today's appointments and their link; whole weeks and the chosen
  day; a free day's way on; another month and back; a retry on failure.
- Real database: the query runs on postgres.js, and the screen at 390 px in
  light and dark.
