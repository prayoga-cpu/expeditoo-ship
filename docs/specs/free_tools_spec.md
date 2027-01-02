# Spec — free tools and their limits (2.138.0)

Pages: `/inventaire-demenagement`, `/calcul-metre-plancher`, `/calcul-poids-volumetrique`,
`/etiquettes-carton-demenagement`, their list `/outils-gratuits`, and the block on
`/calcul-volume-demenagement`. Parents: `seo_aeo_geo_spec.md`, `moving_volume_spec.md`;
claims follow `blog_guides_spec.md` §1.

## 1. The rule

- A free tool solves the problem of the day **completely**: no account, no e-mail, no blurred result.
- It then says where it stops. Each limit must be real, and each « next » something the product does today.
- One way on: `/create`. No price, delay or guarantee is promised.

## 2. Floor metres

- Length × width ÷ 2.4 m, as DSV publishes it (linked). 80 × 120 = 0.4; 100 × 120 = 0.5.
- « Gerbable » counts two levels: `ceil(n / 2)` pallets on the floor.
- Volumetric weight for goods nothing can be stacked on: 1,750 kg per metre, DSV's stated rule
  (its worked example uses 1,800). Shown only when no pallet is stackable. Others differ.
- Six formats at most. A pallet that fits no lorry counts for nothing and says so.
- The trailer table (34, 33, 26) is computed from 13.60 × 2.40 m. It is room, not legal weight.

## 3. Moving inventory

- Twenty lines online, 300 in the Excel file (`FILE_LINES` = `LINES` in the generator).
- Nothing typed is sent or stored; the page says so, and that closing it clears the list.
- The value never enters the request's title: a request is public.
- Customs sentences come from Service-Public F818 and douane.gouv.fr only.
- Files: `python3 scripts/make-inventory-files.py`; for the PDF, add `--html DIR` and print that page with Chrome.

## 4. Volumetric weight

- Parcels: length × width × height in cm ÷ 5,000. Which carriers apply it comes from Sendcloud and is named so.
- Road, stackable: 333 kg per m³ (DSV). The charged weight is the higher of the two, parcel by parcel.
- Six formats at most.

## 5. Box labels

- Seven rooms, one colour each, 48 labels at most, eight to an A4 page. Numbers run through the whole move.
- Printed from a hidden frame; the name typed is escaped, never sent.

## 6. The list

- `src/content/free-tools.ts` is the only list; a test checks that each page exists and is in the sitemap.
- The menu and the footer have one « Outils gratuits » entry, next to the volume page that was already there.

## 7. Tests

`loading-metres.test.ts`, `moving-inventory.test.ts` (arithmetic, prefill round trip, claims, files exist) and `FreeTools.test.tsx` (use, limits, next step).
