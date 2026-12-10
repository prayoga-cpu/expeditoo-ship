# A pickup or delivery photo without a location fix

Decision of 2026-12-10 on U17 (« valider la livraison sans photo »). Amends
`shipment_photos_spec.md` §2: the photo stays mandatory, the fix does not.

## 1. Why

`→ PICKED_UP` and `→ DELIVERED` need a photo of the stage, and a photo needed
a live `navigator.geolocation` fix. A phone that refuses the permission, has no
GPS lock indoors, or has no geolocation at all left the driver with a delivered
parcel and no way to say so — and no way to their payout. A button that skips
the photo would remove the evidence; accepting the photo without the place
removes only what the phone could not give.

## 2. Behaviour

- The capture first asks for a fix, exactly as before. On any location failure
  (denied, timeout, unavailable, unsupported) the same photo is kept and the
  driver is asked: « Réessayer avec la position » or « Envoyer sans position ».
  Nothing is sent without a position unless the driver presses that button.
- `POST /api/shipments/:id/photos` accepts `lat` and `lng` **both or neither**
  (`LOCATION_INCOMPLETE` otherwise). `accuracyM` is ignored without them.
- Stored with `captured_lat`, `captured_lng`, `captured_accuracy_m` and
  `captured_address` null (`0052`, loosening only). Never geocoded, never
  given a guessed place.
- The burn-in band reads « Position indisponible · <ref> » in place of the
  coordinates line. The server timestamp line is unchanged.
- **Flagged to staff**: the timeline event reads « Photo de … ajoutée sans
  position » with `withoutLocation: true` in its metadata, and every gallery
  (driver, client, admin) shows the badge « Sans position » instead of
  coordinates.
- Everything else holds: stage window, six photos per stage, image only,
  executing parties only, no update path, admin-only soft removal, and the
  client's attestation still moves nothing (gotcha 10).

## 3. Consumers

`ShipmentPhotoView.capturedLat` / `capturedLng` are `number | null`. The
Flutter `suivi_de_livraison` screen reads the same view over
`GET /api/expedion/quotes/:id/photos` and must print « Position indisponible »
when they are null — to do in `expedion_encheres` before that app ships.

## 4. Test coverage required

- Service: no-fix capture stores nulls, skips the geocoder, stamps with null
  coordinates, writes the « sans position » event.
- DTO: neither → accepted; one of the two → refused.
- Stamp: renders with null coordinates.
- Migration applied once on a real database.
