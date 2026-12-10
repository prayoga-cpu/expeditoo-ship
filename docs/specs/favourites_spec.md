# Favourites: people you worked with, kept

U3 (« répertoire des chauffeurs favoris avec la liste des villes associées »)
and T9 (the same for a driver's requesters). Decision 7 of 2026-12-10: the
requester's list first, the carrier's after it — built together, because they
are one table and one rule read from two sides.

## 1. The rule: a shared run is the authorisation

Someone can be kept only by a person who was on the other side of a run with
them that was **not cancelled**: a requester keeps the carrier of their
shipment, a carrier keeps the requester of theirs. Not from a search, an
offer, a thread or « Transporteurs disponibles ».

- That is what stops this being a directory of people. `favouritesService.add`
  re-checks it (`NO_SHARED_JOB`, 409); the button is not the gate.
- It is also why a row may list towns: they are the pickup and delivery towns
  of the **delivered** runs the two did together, which both already know. No
  declared trajet is read, so `is_discoverable` and the consent it carries are
  not involved (`carriers_on_route_spec.md`).
- The Expedion system account can never be kept as a requester
  (`FAVOURITE_NOT_AVAILABLE`): it owns every escalated job, so one tap would
  « favourite » all of that product's clients.
- Nobody keeps themselves. A driver who is not the carrier of the run keeps
  nobody: the run's `carrier_id` is the carrier.

## 2. Data

`favourites` (`0054`): `id`, `user_id` (the owner), `favourite_user_id`,
`kind` (`carrier` | `requester`), `created_at`; unique on the three. Both
foreign keys cascade. Private to the owner: the person kept is not told, and
staff have no screen for it.

## 3. API

| Route | Answers |
|---|---|
| `GET /api/favourites?kind=` | the viewer's list: `{ id, kind, person: { id, name, image }, rating, ratingCount, jobsTogether, routes[≤5] }` |
| `GET /api/favourites?kind=&userId=` | `{ favouriteId, canAdd }` for the button |
| `POST /api/favourites` `{ userId, kind }` | adds, idempotently; `NO_SHARED_JOB`, `FAVOURITE_NOT_AVAILABLE` |
| `DELETE /api/favourites/:id` | removes the viewer's own row; anyone else's is `FAVOURITE_NOT_FOUND` (404) |

The view carries no phone, e-mail or address. `person.id` is there because
« Contacter » opens a conversation with it, and the delivery page already
shows the same id to the same viewer.

## 4. Screens

- **On a delivery / a run** (`DeliveryDetail`, the counterpart card):
  « Ajouter aux favoris » / « Retirer des favoris ». Absent, not disabled,
  when the person cannot be kept.
- **« Mes favoris »** at `/profile/favourites`, linked from the profile's
  account links: « Transporteurs » for everyone, « Demandeurs » as well for a
  carrier. Each row: name, runs delivered together, rating when there is one,
  up to five « ville → ville », « Contacter » (opens or reuses the
  conversation) and « Retirer ». Empty states lead to the deliveries or the
  trips, where the button lives. Phone standard: card `p-3`, title 14, meta 12.

## 5. Not built

A filter of the board or of « Transporteurs disponibles » by favourites; a
notification to a favourite carrier when the requester posts. Both are asks
nobody has made yet.

## 6. Test coverage required

- `favouritesService`: adds only after a shared run; refuses self and the
  system account; `status` for kept / may keep / may not; `remove` of a
  foreign row is 404; the view groups duplicate trajets, caps at five and
  reads the carrier's rating for a carrier and none of zero.
- The DAL's queries and `0054` run once on a real database.
