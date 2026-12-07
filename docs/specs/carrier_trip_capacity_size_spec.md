# A trip's free space as a size (T15)

Client sheet of December, row T15: « page mes trajets : capacité disponible du
véhicule : indiquer les tailles plus que le poids ». A trip (`carrier_routes`)
declared its free space as `capacity_kg` only, typed in a `type="number"` box,
and nothing about volume.

## 1. Vocabulary

The sizes are the `/create` presets — `SIZE_PRESET_IDS` and
`SIZE_PRESET_DIMENSIONS` in `src/features/app/create/cargo.ts`, re-exported by
`src/lib/cargo-size.ts` — so a trip and a job speak one vocabulary: XS 20×20×20 ·
S 40×30×25 · M 80×60×50 · L 180×80×120 · XL 220×100×200 · XXL 300×150×220 cm,
each « jusqu'à ». If R3 changes those figures, trips follow with no migration.

## 2. Storage

`carrier_routes.capacity_size` (migration `0050`), `text`, nullable, checked to
the six ids. Null = no size declared. Additive: every existing trip reads null.

## 3. Form and card

- `TripRouteFormDialog`: « Place disponible » comes first, six chips XS…XXL
  (one choice, pressing it again clears it); under them the chosen size's
  « Jusqu'à L × l × h cm · {exemple} », or a hint saying it is optional.
- The weight stays, relabelled « Poids maximum (kg), facultatif », now a
  `NumericInput` (`NUMERIC_RULES.KG`) read with `parseDecimal`: « 45,5 » is
  45.5, where `parseFloat` read 45 (gotcha 18).
- `TripRouteCard` shows « Jusqu'à M » before the weight.

## 4. Matching

`matchRoute` (`src/lib/route-match.ts`) — the one predicate behind the trip
alerts (`carrier-route-alerts.service.ts`) and « Transporteurs disponibles »
(`carrier-discovery.service.ts`) — refuses a job that does not fit the declared
size: `fitsSizeCapacity` labels the load with `cargoSizeLabel` (sorted sides,
so a load on its side is the same load) and admits it when that label is the
declared size or smaller. The presets nest, so this is exact.

**Excludes nothing** when the trip declares no size, or the job never said how
big it is (no dimensions, a move given in m² or m³) — the rule a trip with no
weight already follows (carriers_on_route_spec.md §3.4). Past XXL fits no
declared size.

The SQL prefilter does not read the size: it may narrow, never decide.

## 5. Not in this change

The trip card's « Voir les demandes » link to the board still filters on
weight only. The board has no size filter, and a size carried in the URL with
nothing on the search card showing it would hide jobs with no way to see why.
A board size filter is its own change.

## 6. Test coverage

- `cargo-size-capacity.test.ts`: exact size, smaller, larger, on its side,
  past XXL, no capacity, no dimensions.
- `route-match.test.ts` « size capacity »: too big, fits, either side silent.
- `carrier-routes.service.test.ts`: the DTO takes a preset and refuses another
  word; an edit keeps, changes and clears the size.
- `tripCapacitySize.test.tsx`: six chips, the chosen size's dimensions, clear
  on second press, « 45,5 » → 45.5, empty → null.
- Migration `0050` applied with every earlier one to a scratch database,
  re-run, and its constraint checked (accepts `m` and null, refuses `huge`).
