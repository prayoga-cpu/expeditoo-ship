# A carrier's reviews, from their offer (U9)

Client sheet of December, row U9: « créer rubrique avis et consulter les avis
transporteur ». Reviews were left on `/deliveries/[id]` and read on
`/profile/reviews` (your own); an offer showed a carrier's rating with no count
and no way to read what was behind it. `PublicProfile` exists but is mounted in
admin only.

## 1. Behaviour

- **`/carriers/[id]`**, `id` = the carrier's user id (`offers.carrier_id`).
  Signed-in only: `/carrier` in `src/proxy.ts` already prefixes `/carriers`.
- It renders `Reviews` (the `/profile/reviews` screen: average, distribution,
  the two tabs, the list) for that user, titled with the carrier:
  avatar, **« Jean D. »** (`shortName`), the verified badge, and
  « Transporteur · Membre depuis {mois année} ».
- Each review's author is printed « Jean D. » there too (`shortAuthors`): the
  clients who wrote them never published their name to a stranger. Your own
  `/profile/reviews` and the admin view keep the full name.
- **Only a carrier has this page.** An account without the `carrier` role, or
  an id that does not resolve (404), shows « Utilisateur introuvable » with
  « Retour ». Any other failure shows `LoadErrorState` with « Réessayer »
  (no_dead_ends_spec.md).
- **The way in**: on `OfferCard`, the rating line is a link,
  « ★ 4,5 · voir les avis » → `/carriers/{carrier.id}`. « voir les avis »
  wears the link colour at rest (`text-info-ink`, 2.114.1): a phone has no
  hover, and muted grey made it read as one more fact line. The link is a
  32 px target without moving the row.

## 2. What it reads

No new endpoint. `GET /api/users/[id]` (id, name, image, createdAt, roles,
isVerified), `GET /api/users/[id]/reviews` and `GET /api/users/[id]/stats`,
all three already public. The page prints less than they answer (the short
name, never the full one).

## 3. Not in this change

- A review **count on the offer card** would need `carriers.total_ratings`
  joined into the offer projection (`PARTY_FIELDS`); the page shows the count.
- Rating on an escalated job stays as it is: that is the open half of T20
  (STATUS portal §2).
- « Transporteurs disponibles » (carriers_on_route_spec.md) is addressed by an
  opaque `matchId` and never carries a user id, so it does not link here.

## 4. Test coverage

- `CarrierProfile.test.tsx`: short name and meta line, `Reviews` called with
  `userId` and `shortAuthors`; non-carrier and 404 → not found with a way
  back; 500 → retry.
- `Reviews.test.tsx`: a given `heading` replaces the default title.
- `OfferCard.test.tsx`: the rating links to `/carriers/{id}`.
