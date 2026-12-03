# Mobile density standard (2.108.0)

**Source:** the owner, 2026-12-03, from three phone screenshots (Instagram, WhatsApp,
« Mes offres »): the app's text is sometimes too big and its spacing too generous;
the proportions should follow **Instagram**, WhatsApp second.
**Plan:** `docs/plans/plan_mobile_density.md`.

## 1. What was measured (393 pt-wide phone)

| | Expeditop before | Instagram | WhatsApp |
|---|---|---|---|
| Body / item title | 17 px | 14 | 17 |
| Secondary | 14.9 px | 12–13 | 15 |
| Page title | 25.5 px | ~20 | 34 |
| Text inset from the screen edge | ~26 | ~12 | ~16 |
| Bottom bar | ~72 + 12 air, 12.75 px labels | 49, no labels | ~60, 10–11 px labels |
| One list item | ~310 (a card) | — | ~69 (a row) |

## 2. The standard (below `sm`, 640 px; from `sm` nothing changes)

**Root font size is 16 px everywhere.** The 106.25 % rule below `lg` (2.94.0, client #28 / #4)
is removed: it scaled every rem-based size, spacing included, by 6 %, and Instagram's body is
smaller than the 16-px default, not larger. Tailwind's scale then reads literally:

| Role | Class | Size | Notes |
|---|---|---|---|
| Page title | `text-xl font-semibold` | 20 | was `text-2xl` (24→25.5); `sm:text-2xl` restores it |
| Item title, username-like labels | `text-sm font-semibold` | 14 | |
| Body | `text-sm` | 14 | |
| Meta (dates, refs, hints) | `text-xs text-muted-foreground` | 12 | |
| The one figure on a row (a price) | `text-base font-semibold` (mono) | 16 | **one** emphasis per row |
| Form inputs | `text-base` | 16 | **never lower**: iOS zooms the page on focus under 16 |
| Bottom-bar label | `text-[11px]` | 11 | |

Spacing:

| What | Phone | From `sm` |
|---|---|---|
| Card padding | 12 (`p-3`) | what the screen already had (16–24) |
| `Card` primitive default | `py-3 gap-3`, content `px-3` | `py-6 gap-6`, `px-6` |
| Gap between rows inside an item | 4–6 | unchanged |
| Gap between items in a list | 8 (`space-y-2`) | `space-y-3` |
| Bottom bar | item `min-h-12` (48), capsule padding 6 → ~60 | n/a (bar is hidden from `lg`) |

Not changed: tap targets (buttons stay 36 px; Instagram's own are 32 but we keep a margin
for thumbs), the shells' 8 px gutter, desktop (`lg+`).

## 3. Rules

1. **One emphasis per row.** Title *or* price is bold, not both plus bold labels.
2. **Facts that belong together share a line**: status · reference · price; route · dates.
3. A single obvious action makes the **whole card the link**; extra buttons are only for
   actions that are not « open ».
4. A new phone surface uses these classes; it does not invent a size.
5. Inputs never go under 16 px (`root-font-size.test.ts` pins it).

## 4. « Mes offres » (the model for the other lists)

One offer = four rows: **(1)** status badge · reference · price right-aligned;
**(2)** job title, clamped to two lines; **(3)** route and requested dates on one muted line
group (`text-xs`); **(4)** the driver's slot, then the actions as small (`sm`) buttons — not a whole-card link, because the card carries the counter-offer buttons. Target ≈ 140 px per offer
against ≈ 310.

## 5. Test coverage required

- `root-font-size.test.ts`: no root font-size override anywhere in `globals.css`; shells
  still carry the 88 px reserve class; no fixed-pixel text in messages / home / signup except
  the documented `text-[11px]` nav label (which lives in `components/layouts`).
- `FloatingNav.test.tsx`: items are `min-h-12`; labels `text-[11px]`.
- `MyOffers.test.tsx`: status, reference, price, title, route, slot and the open / withdraw
  actions still render; the card links to the job.
- `card` default padding classes pinned in a small test.

## 6. Out of scope

Edge-to-edge dividers instead of cards (a restyle of every list; decide after seeing this),
desktop density, button heights, the landing page.

## 7. Applied in 2.109.0

Board `JobCard` and `RouteSearchBar`, « Mes demandes » (`JobRow`, `RequestSummary`,
`RequestCompactRow`, `RequestTile`), `DeliveryCard`, `TripRouteCard` and the other list
and detail screens follow §2: item titles `text-sm` (or `text-base sm:text-lg` where the
title is a section heading or a price), unsized subtitles `text-sm sm:text-base`,
`CardContent` `p-3`. The board keeps « Faire une offre » full-width on a phone, and hides
the « near city » bearing below `sm`.

## 8. Applied in 2.110.0

`TripRouteCard` is one route line on a phone, with icon-only Edit / Delete (labels stay for
screen readers); the card is ~230 px against ~368. A `CardContent` inside the `Card`
primitive must not add vertical padding of its own on a phone: `Card` is already `py-3`, so
it is `px-3 py-0 sm:p-…` (six carrier / request cards fixed; `Profile`, `PublicProfile`,
`ConfirmMilestone`, `AdminSupportChats` still double it). `JobDetail` and `JobForm` use
`space-y-3/4 sm:space-y-6`, the `Separator` under a job-page section title is hidden below
`sm`, and the `Stepper` circles are 32 px below `sm`.

## 9. Applied in 2.111.0

*The owner, 2026-12-03: « fix everything and finish up that still open ».* Pass 1 of 2: card
padding (§9.1), the request form (§9.2) and the bottom-bar reserve (§9.3). Pass 2 (phone lists
as edge-to-edge rows) appends its own part below. Measured in Chromium on the demo seed.

### 9.1 Cards: 12 px from the border on a phone, the old value from `sm`

- **Rule.** On a phone the distance from a card's border to its first content is the `Card`
  primitive's 12 px (`py-3` / `px-3`), never 12 + the content's own padding. A child that
  pads itself says `py-0` (or `p-3`) below `sm` and restores its own value from `sm`.
- **Fixed sites.** `Profile` and `PublicProfile` identity cards (`px-3 py-0 sm:p-6 md:p-8`),
  `Profile` quick-link cards (`px-3 py-0 sm:p-4`), `RequestActivityCard` (`px-3 py-0 sm:p-5`),
  `ConfirmMilestone` (`px-3 py-0 sm:p-8`), `AdminSupportChats` rows (`px-3 py-0 sm:p-4`),
  `AddressManagement` load-error card (`py-0 sm:py-6`), the driver's shipment list
  (`MyShipments`: card `py-0 sm:py-6`, row `p-3 sm:p-4 md:p-6`), the driver's shipment page
  headers and contents (`px-3 sm:px-4 md:px-6`), `OfferCard` (`p-3 sm:p-5`), the job page's
  `BidPromptCard` (`p-3 sm:p-5`), `FeedbackConsole` tickets (`p-3 sm:p-4`). Left as they
  are: the two centred empty states (`AdminSupportChats`, `AddressManagement`), whose space
  is the design.
- **The primitive no longer leaks its `sm:` values (found on the way).** 2.108.0 made `Card`
  `gap-3 py-3 sm:gap-6 sm:py-6` and the slots `px-3 sm:px-6`. `cn()` merges a caller's
  `gap-0`, `p-4` or `p-0` over the base value only, so the primitive's `sm:` value came back
  from 640 px: a `gap-0 space-y-4` card had 40 px between its blocks on a computer instead of
  16, a `p-0` table card a 24 px band above and below, a `CardContent p-0` map 24 px of side
  padding. The primitives now emit their `sm:` value only for what the caller left unsized
  (`fromSm` in `card.tsx`): a caller's own base value applies at every width, as it did
  before 2.108.0. At 1280 px, 62 cards on the walked screens change against 2.110.0 and all
  62 equal a build of the pre-2.108.0 commit (`1723b46`); 177 of 177 cards matched against
  that build have identical padding and gaps.
- **Measured** (`[data-slot=card]` on 52 signed-in screens of the requester, the carrier /
  driver and staff): 196 cards; first content more than 13 px below the border on 39 before
  (up to 29 px), on none after at 360, 390 and 430 px, light and dark, with no horizontal
  overflow on any of the 52. The cards whose first content sits more than 13 px from the
  left are centred layouts (the identity header, the withdrawal history rows), not padding.

### 9.2 The request form (`/create`), shorter on a phone

Nothing removed: every field, option, validation and stored value stays, and from `sm` the
form is unchanged except the assistant card's gaps (§9.1). Below `sm`:

- **Request assistant**: one line — its title, truncated, and a chevron — until tapped. The
  header is a button named by the title (`aria-expanded`, `aria-controls`); the collapse is
  CSS on the one tree (`max-sm:group-data-[open=false]/assistant:hidden`), never a second
  copy, so the box, its buttons and the OpenAI notice are always rendered and the notice is
  on screen whenever anything can be typed or sent. From `sm` it is always open.
- **Lede** `text-xs`; page and step gaps `space-y-3`; stepper margins 8 / 12 px.
- **Weight**: seven chips, three to a row (`min-h-9`, label only); the chosen bracket's
  example is said once under the grid (`ChosenHint`). **Size**: six chips, three to a row,
  each with its centimetres — never hidden from the person choosing (cargo_input_spec.md §4) —
  and the chosen preset's example under the grid. From `sm`, the 92 px cards as before.
- **Toggle rows** (fragile, help, packaging, exact volume): description `text-xs`; packaging
  rows 8 px apart.
- **Photos**: the dropzone is one row (40 px icon beside the text), the camera button 40 px;
  illustration thumbnails 48 px.
- **When**: « Du » / « Au » side by side; the seven days in seven columns (box over name);
  the four times of day on one row of pills at 12 px; hints `text-xs`.
- **Where**: the kind of place and the floor share a row (the lift takes the next); the map is
  176 px (224 from `sm`); the address-book buttons `text-xs`; the map search and link boxes
  16 px (they were 12: iOS zoomed the page on focus).
- **Budget**: estimate and hint `text-xs`; « Comment ça marche ? » `text-xs` with 20 px
  numbers.
- **Measured at 390 px** (page height, light and dark identical; overflow 0 at 360 / 390 /
  430):

  | Step | Items before | after | Move before | after |
  |---|---|---|---|---|
  | 1 Quoi | 3,364 | 1,996 | 1,626 | 1,306 |
  | 2 Quand | 1,542 | 1,242 | 1,482 | 1,210 |
  | 3 Où (saved addresses) | 1,702 | 1,406 | 1,642 | 1,374 |
  | 3 Où (two new addresses, maps) | 2,510 | 2,102 | — | — |
  | 4 Budget | 933 | 753 | 873 | 721 |

  A draft saved from step 4 of each kind stores the same values as before (bracket ceiling,
  preset centimetres, budget).

### 9.3 The bottom-bar reserve: the bar's real footprint plus 8 px

- The capsule is 62 px with one-line labels and **70 px when a label takes two lines** —
  « Mes demandes » does at every phone width, so the requester's bar is 69.3 px and the
  admin bar (two-line labels by design) 70; the carrier's and the driver's are 62. The fixed
  88 px reserve was 6 px more than the carrier needed and 1.3 / 2 px short of the requester's
  and the admin's bar plus an 8 px gap.
- `FloatingNav` and `AdminBottomNav` measure their capsule (`useBottomBarHeight`,
  ResizeObserver) and write `--bottom-bar-height` on `<html>`; `globals.css` defines
  `--bottom-bar-reserve: calc(var(--bottom-bar-height) + 20px + env(safe-area-inset-bottom))`
  — the capsule, its 12 px of air, an 8 px gap and the inset — with 62 px as the value before
  the bar has measured itself. The three shells pad `<main>` by it
  (`pb-[var(--bottom-bar-reserve)]`) and the impersonation banner stands on it. No `88px`
  is left in the app (the landing page's two are unrelated).
- **Measured** at 360 / 390 / 430, light and dark, list scrolled to its end with the bar
  shown: the last item clears the bar by 16 px on all four shells (14.5 / 22 / 22 / 14
  before); the message composer by 32; the impersonation banner sits 8.7 px above the bar
  (6.7 before); toasts come from the top on a phone. With a 20 px safe-area inset at 390 and
  820 px the reserve grows by the inset and every case still clears.

### 9.4 Test coverage required

- `src/components/ui/__tests__/card.test.tsx`: the default classes; a caller's base gap or
  padding suppresses the primitive's `sm:` value, side by side; a `sm:`-only class does not.
- `src/components/layouts/__tests__/use-bottom-bar-height.test.tsx`: the height is
  published, follows a wrap (rounded up), survives a hidden bar, is removed on unmount, and
  nothing happens without ResizeObserver.
- `src/components/__tests__/bottom-bar-safe-area.test.ts` and
  `src/__tests__/root-font-size.test.ts`: shells, banner and `globals.css` use the reserve;
  both bars measure themselves; no `88px` left.
- `src/features/app/create/__tests__/RequestAssistant.test.tsx`: the phone disclosure is a
  button named by the title, toggles `aria-expanded` and `data-open`, folds by class only,
  and the box and the OpenAI notice exist once and inside the folded part.
- The existing `WhatStep`, `WhereStep`, `TimingField`, `BudgetStep`, `MovingFields`,
  `PackagingField` and `DraftForm` suites pass unchanged.
- A Chromium pass (not a unit test) at 360 / 390 / 430, light and dark, for §9.1–§9.3.
