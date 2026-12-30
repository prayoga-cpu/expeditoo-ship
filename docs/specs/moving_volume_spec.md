# Spec — moving-volume calculator (2.136.0)

Page: `/calcul-volume-demenagement`. Code: `src/content/moving-volume/`,
`src/features/marketing/ui/VolumeCalculator.tsx`. Parent: `seo_aeo_geo_spec.md`;
claims follow `blog_guides_spec.md` §1.

## 1. Rules

- A volume is always **computed from the dimensions shown beside the item**. No
  quoted average, no « 1 m³ per 2 m² » rule of thumb: none has a source we checked.
- The 15 % margin for empty space is EXPEDITOP's own caution and is named so.
  The result rounds **up** to the half cubic metre.
- The four example homes are lists of the page's own items. The page says they
  are not averages.
- No price, no delay, no guarantee. Van sizes are « environ ».
- French only, like the guides, so the words live in the content file and not in
  `messages/`. The menu and footer labels are in both languages.

## 2. From the page to a request

`requestHref` opens `/create?type=moving&title=Déménagement, environ N m³`. The
title goes through `parseRequestPrefill` like any other link; a test checks it
arrives whole. The list itself is copied by hand: the prefill has no description
key, and adding one would let a link write text into someone's request.

## 3. Screen

Quantities by room with − / + and a 16 px box. The total sits in a sticky card,
`role="status"`. Item and example tables are in the HTML for readers and crawlers.

## 4. Tests

`moving-volume.test.ts` (arithmetic, bounds, prefill round trip, claims) and
`VolumeCalculator.test.tsx` (typing, example, clearing).
