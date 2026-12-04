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
desktop density, button heights, the landing page. *The dividers were decided by the owner on
2026-12-03 and are in scope since 2.111.0: §9.5.*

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
form is unchanged except the assistant card's gaps, which are the `Card` fix of §9.1 (its own
`gap-4` is honoured again: step 1 is 24 px shorter from `sm`). Review round 1 found one more
difference and removed it: the weight's phone-only `ChosenHint` was the fieldset's last child
in the « Je ne sais pas » state, and `space-y` counts a `display:none` last child, so from
`sm` the card grid gained 12 px; the grid and its hint now share one wrapper (§9.7). Below `sm`:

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

### 9.3 The bottom-bar reserve: the bar's real footprint plus 8 px, at every width where the bar shows

- The bar is `lg:hidden`: it shows from 0 to 1,023 px, so the reserve follows it **on tablets
  and landscape phones too** (owner's decision, 2026-12-04: a reserve that follows its bar at
  every width where the bar shows is a fix, not a regression; the records name it).
- The capsule is 48 px items + padding + 2 px border: **58 px on a phone** (padding 4 px,
  `max-sm:p-1`), **62 px from `sm`** (padding 6 px as before) while every label fits on one
  line, and 8 px more once one takes two (the admin bar's did until review round 2, §9.8: 66 / 70; it is 58 / 62 now). The
  requester's « Mes demandes » wrapped at every phone width (69 px); it is « Demandes » /
  « Requests » on the bar since review round 1 and the full wording is the link's
  `aria-label` (`FloatingNavItem.fullLabel`), so MOBILE-UI's « ≤ 60 px, one line » holds.
- `FloatingNav` and `AdminBottomNav` measure their capsule (`useBottomBarHeight`,
  ResizeObserver) and write `--bottom-bar-height` on `<html>`; `globals.css` defines
  `--bottom-bar-reserve: calc(var(--bottom-bar-height) + 20px + env(safe-area-inset-bottom))`
  — the capsule, its 12 px of air, an 8 px gap and the inset — with 58 px as the value before
  the bar has measured itself. The three shells pad `<main>` by it
  (`pb-[var(--bottom-bar-reserve)]`) and the impersonation banner stands on it. No `88px`
  is left in the app (the landing page's two are unrelated).
- **Reserve measured against the fixed 88 px of 2.110.0**: phone 78 (carrier, driver,
  requester and, since §9.8, admin: 10 less); tablet 82 (6 less) on all four. The
  impersonation banner moves with them.
- **Measured** at 360 / 390 / 430, light and dark, list scrolled to its end with the bar
  shown (pass 1, with the 62 / 70 px bars): the last item clears the bar by 16 px on all four
  shells; the message composer by 32; the impersonation banner sits 8 px above the bar;
  toasts come from the top on a phone. With a 20 px safe-area inset the reserve grows by the
  inset.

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

### 9.5 Lists on a phone: edge-to-edge rows (pass 2)

*The owner, 2026-12-03: « finish it » — the dividers §6 left for later.*

- **Rule.** Below `sm` (640 px) a list of repeated items renders as **full-bleed rows
  separated by 1 px dividers**: the list reaches through the shells' 8 px gutter to both
  edges of the screen; each item has **no radius, no side or top border, no drop shadow and
  no gap or margin** to the next, and a 1 px line in its border colour under it. Each row
  keeps its own **12 px inner padding**, so its text sits 12 px from the screen's edge
  (Instagram ≈ 12). **From `sm` nothing changes.**
- **Stays a card:** page sections, detail cards, forms, dialogs, dashboard widgets (the
  « Mes demandes » digest on the dashboard included), stat tiles, the « cartes » (tiles) view
  of « Mes demandes », any list *inside* a card (the bleed would cut through the card's
  padding: `DocumentChecklist`, `PaymentMethods`, `IncidentList`, the Supervision
  « Demandes récentes », the planner's stops) and real tables (transactions, carrier
  statement, every admin data table).
- **The primitive, once** (MOBILE-UI rule 5). `RowList` (`src/components/ui/row-list.tsx`)
  marks the list container with `data-slot="row-list"` and adds no class: the caller's own
  classes are the list from `sm`, so the stack keeps exactly the spacing it had (a list whose
  items were direct children of a spaced parent carries the parent's `space-y-*` / `gap-*`).
  `asChild` marks a `ul` of the caller's own. The phone layout is one unlayered block in
  `globals.css`, `@media (max-width: 639.98px)`:
  - the list: `width: calc(100% + 1rem); max-width: none; margin-inline: -0.5rem; gap: 0`;
  - every item: `margin-block: 0` (cancels `space-y-*`);
  - the row's surface — the item itself, or the one `[data-slot=card]` the item wraps (a
    `Link` or a `div` around a `Card`): `border-radius: 0; border-width: 0 0 1px;
    --tw-shadow: 0 0 #0000` (the drop shadow only; a ring is another layer);
  - a **highlighted** row (`data-accent` on its surface): `border-left-width: 3px` in the
    row's own border colour, the bottom line back to `var(--border)`, and
    `--tw-ring-shadow: 0 0 #0000` — the bar replaces the ring;
  - a row that is focusable, or the focusable child that fills it: `outline-offset: -2px;
    --tw-ring-inset: inset`, so the focus ring is drawn inside the row, where the screen's
    edge cannot clip it.
  - It sets no colour, background, opacity or padding: a hover tint, the hover border colour
    (on the line), a dimmed row (a paused trip, `opacity-60`), an unread dot and a badge stay
    as the item draws them. Unlayered, like the tones, so it beats the items' layered
    `rounded-*`, `border`, `shadow-*`, `space-y-*` and `gap-*` without `!important`. The
    item-is-the-surface rule uses `:has()`; a browser without it (iOS < 15.4) drops that
    rule only and shows those items as touching cards.
- **Highlighted rows** (`data-accent`): the board's job under the pointer (`JobCard
  isHighlighted`, which also lights its map pin), the accepted offer and Expeditop's pick on
  the job page (`OfferCard`), the default address (`AddressManagement`), the chosen request in
  the map view (`RequestsMap`).
- **Applied to** — 28 lists in 26 files, each item a row:

  | Screen | List | Row |
  |---|---|---|
  | Board (`/expedion`) | `JobBoard` | `div` › `JobCard` |
  | « Mes offres » | `MyOffers` | `OfferRow` |
  | « Mes demandes », detailed / compact / map | `MyRequestsPanel`, `RequestsMap` | `JobRow`, `RequestCompactRow`, `li` |
  | « Mes demandes », history | `DeliveryHistoryPanel` | `DeliveredRequestCard` |
  | Job page, offers | `JobDetail` (`OfferSection`) | `OfferCard` |
  | Job page, carriers on the route | `AvailableCarriersPanel` | `CarrierMatchCard` |
  | Deliveries | `Deliveries` | `Link` › `DeliveryCard` |
  | Trips: planned / offers / in progress / done | `PlannedTripsPanel`, `PendingOffersPanel`, `ActiveTripsPanel`, `CompletedTripsPanel` | `TripRouteCard`, `PendingOfferCard`, `Link` › `ActiveTripCard`, `CompletedTripCard` |
  | Fleet | `CarrierFleetScreen` | `VehicleCard` |
  | Notifications | `Notifications` | `NotificationItem` |
  | Conversations (requester, carrier, driver) | `Messages` | `MessageRow` |
  | Reviews | `Reviews` | `ReviewCard` |
  | Addresses | `AddressManagement` | `AddressCard` |
  | Public profile, active jobs | `PublicProfile` | `JobCard` |
  | Withdrawal history | `WithdrawalPanel` | `Card` |
  | Driver's shipments | `MyShipments` | `Card` |
  | Staff: awards (two lists), support, activity, feedback, incidents, withdrawals | `AwardQueue`, `AdminSupportChats`, `PagedList`, `FeedbackConsole`, `IncidentQueue`, `WithdrawalQueue` | `Link` › `QueueCard`, `Card`, `ActivityRow`, `FeedbackRow`, `QueueRow`, `Card` |

  `ListingReviews` would qualify but renders nowhere.
- **Rows that padded more than 12 px on a phone** now pad 12: `NotificationItem` `p-3 gap-3`
  (`sm:p-4 sm:gap-4`, its unread dot `top-3 right-3`), `ReviewCard` `p-3` (`sm:p-4 md:p-6`),
  the staff activity rows `p-3` (`sm:p-4`). `MessageRow`'s line moved from the inner swipe box
  to the row (the same pixels from `sm`); its avatar and text sit 12 px from the screen on a
  phone. `WithdrawalPanel`'s history row is a row below `sm` (`max-sm:flex-row`); from `sm`
  it keeps the centred column noted under §9 « open ».
- **The conversation list.** Its sticky header spans the screen on a phone
  (`max-sm:-mx-2 max-sm:px-2`) so its line meets the rows', with `z-10` over the rows'
  avatars and swipe layers; the list box stops clipping on a phone (`max-sm:overflow-visible`;
  `<main>` scrolls it).
- **Text boxes under 16 px (found on the way).** The conversation search (`Messages`), the
  phone field's country search (`phone-input.tsx`, focused as its popover opens) and the
  address form's « Complément d'adresse » (`AddressForm`, a raw `textarea`) were 14 px: a
  caller's bare `text-sm` replaces the primitive's `text-base` at every width, and iOS zooms
  the page on focus under 16. Each is `max-sm:text-base`; unchanged from `sm`.
- **Overflow that `<main>` clipped (found on the way).** `<main>` is `overflow-x: hidden`, so
  `document.documentElement.scrollWidth` cannot see what runs past the screen inside it; the
  walk compares `main.scrollWidth` with `main.clientWidth` too. On 6b25331 four screens ran
  past it, none in a list: the reviews tabs (`Reviews`, also on a public profile) are ~600 px
  on one line, so « En tant que transporteur » sat at x ≈ 360–596 at every phone width,
  clipped and out of reach — they wrap below `sm` (`max-sm:flex-wrap`); the notifications
  header at 360 px (« Tout marquer comme lu » 13.5 px past the edge, the « Messages » tab
  6.5 px) — the header may wrap (`max-sm:flex-wrap max-sm:gap-y-2`) and its title block is
  `max-sm:flex-1`, so the line breaks only when the button cannot fit beside the title even
  with the subtitle wrapped (360 px; from 390 the header is laid out as before), and the tabs
  pad 12 (`max-sm:px-3`); and « Historique des transactions » at 360 px, whose download button's
  unbroken label widened the card header's grid track by 29 px — the label may wrap
  (`max-sm:h-auto max-sm:whitespace-normal`, also on the « Transporteur » tab's relevé
  button).
- **Measured** in Chromium on the demo seed (56 screens of the requester, the carrier /
  driver and staff):
  - From `sm`: at 640, 820 and 1280 px, 1,752 list items and cards have the same box,
    radius, border widths, margins, padding, gaps, shadow and opacity as pass 1 (`89a0c40`):
    0 differences. Against `6b25331` (2.110.0) 260 differ, and that list is byte-identical
    to pass 1's own against `6b25331` (144 card gaps and 21 paddings, §9.1); no radius,
    border width, margin or shadow differs anywhere.
    On the planned trips, positions follow the trips' last change, which the paused-trip check
    below moves: walked on the same data, pass 1 and this branch agree there too (118 items).
  - Below `sm`: 56 screens × 360 / 390 / 430 × light / dark, 210 list instances, 2,346 rows.
    Every list runs from x = 0 to the screen's right edge; the rows touch (0 gap); radius 0; a
    1 px bottom line and no other border (plus the 3 px bar on highlighted rows); no drop
    shadow. The content of the first three rows of each list starts 12 px from the edge (510
    samples; 15 on the 12 highlighted ones, bar plus padding) and ends at least 11 px from the
    other. Horizontal overflow 0 px, of the document and of `<main>`, on all 56 screens.
  - Density at 390 px: the 35 lists are 8.9 % shorter than on pass 1 (66,284 → 60,358 px;
    9.8 % against 6b25331) — the gaps gone, and 16 → 12 px padding where rows had it: the
    withdrawal history −41 % (a row instead of a centred column), planned trips −16 %,
    reviews −15 %, notifications −13 / −15 %, the staff activity lists −13 to −16 %, « Mes
    offres » −7.6 %, the board −4.8 %; the conversation lists, rows already, are unchanged.
  - States, 27 checks each in light and in dark: hover (the board row's bar; a link row's line
    and title colour); keyboard focus drawn inside a link row and a link around a card
    (`outline-offset: -2px`, 0 px from both edges) and on screen for a job's own link; the
    3 px bar without a ring on the four highlighted kinds; a paused trip at opacity 0.6 (put
    back on after); unread dots 12 px from the edge and the top; « Faire une offre » the
    row's width less 24 px at 360 / 390 / 430; the three text boxes 16 px at 390 and 14 px at
    640; the reviews' third tab inside the screen and tappable at 360 / 390 / 430; the
    notifications button on its own line at 360 and beside the title at 390 / 430, where the
    header is 70 / 50 px as on 6b25331.

### 9.6 Test coverage required (pass 2)

- `src/components/ui/__tests__/row-list.test.tsx`: the marker and `asChild` add no class;
  the phone block applies below `sm` only, is unlayered and has no `!important`; the bleed;
  the flattening of the item or of the card it wraps; the accent bar; the inset focus ring;
  no colour, background, opacity or padding; every list above wears `RowList`; the tiles and
  the dashboard digest do not.
- `src/__tests__/root-font-size.test.ts`: no `Input`, `Textarea` or raw text box (`input`
  other than a checkbox, radio, file… picker, `textarea`) shrinks its text under 16 px on a
  phone without `max-sm:text-base`.
- The `JobCard` suite still pins « Faire une offre » full-width on a phone; the suites of the
  touched lists (`MyOffers`, `Notifications`, `MessageRow`, `Reviews`, `WithdrawalPanel`…)
  pass unchanged.
- A Chromium pass at 360 / 390 / 430 (light and dark) and at 640 / 820 / 1280 against the base.

### 9.7 Review round 1 (2026-12-04)

- **What differs from `sm` up against 2.110.0 (production), complete list.** (1) The `Card`
  fix of §9.1: 62 cards, including `/create` step 1's assistant card (24 px shorter), and the
  identity cards and driver shipment headers at 640–767 px. (2) The bar reserve of §9.3 on
  640–1,023 px and the impersonation banner standing on it. (3) The bar's visible label
  « Demandes » / « Requests », one component shown up to 1,023 px. (4) The notification
  dismiss button on a coarse pointer (`pointer-coarse:`): visible and 32 px on a touch screen
  of any width, hover-revealed with a mouse as before. Nothing else may differ; anything else
  found is a regression.
- **« Je ne sais pas » no longer makes `/create` taller** (§9.2): `WeightBracketField` wraps the
  card grid and `ChosenHint` in one `div`. Measured in Chromium at 640 / 820 / 1280: the
  fieldset has the same height empty and unsure, the grid's `margin-block-end` is 0.
- **`Card` primitive**: `gap-x-*` / `gap-y-*` are counted per axis (a caller that sized only
  one leaves the other to the primitive: `sm:gap-y-6` / `sm:gap-x-6`), and the logical
  `ps-*` / `pe-*` sides count as sized sides. No call site used either.
- **The request assistant, folded while dictating, stops the recording** (`toggle` calls
  `voice.stop()` when it folds a recording box); what was said still lands in the box.
- **Bar label** (§9.3). **Notification dismiss**: `NotificationItem`'s button is
  `opacity-0` with hover/focus reveal on a mouse; below `sm` and on `pointer-coarse` it is
  `opacity-100`, `text-muted-foreground`, `size-8` with `-my-1.5 -mr-2` so the row keeps its
  22 px header height (measured 32 × 32 px, row 22 px, light and dark at 390).
- **Test coverage added**: `WhatStep` (hint outside the fieldset's own children, wrapper last),
  `WhereStep` (kind-of-place / floor / lift cells of one grid), `card.test.tsx` (axes, logical
  sides), `RequestAssistant` (fold stops a recording; fold with none running is a no-op),
  `BottomNav` (short visible label, full `aria-label`, both languages),
  `bottom-bar-safe-area` (58 px phone capsule, `p-1.5` from `sm`), `NotificationItem`,
  `MessageRow` (one divider), and `data-accent` in `OfferCard`, `JobCard`,
  `AddressManagement`, `RequestsMap`.

### 9.8 Review round 2 (2026-12-04)

- **The admin bar is one line, 58 px** (MOBILE-UI.md: labels on one line, bar ≤ 60 px, a label
  that wraps gets a shorter word). `AdminNavEntry.barLabelKey` (`nav.ts`) points at a bar-only
  label under `admin.navigation.bar.*`: FR « Passerelle », « Attribution », « Clients »,
  « Support »; EN « Bridge », « Award queue » (unchanged, it fits), « Clients », « Support ».
  The sidebar and the page headings keep `labelKey`. The link's `aria-label` carries the full
  wording (plus the badge count, which an `aria-label` would otherwise hide), and the visible
  word is inside it (label in name). The items are `min-h-12` like `FloatingNav`, so the capsule is
  **58 px on a phone and 62 px from `sm`** at every width the bar shows, and the reserve
  78 / 82: the same on all four shells. 1,024 px and up: the bar is hidden as before.
- **The unread dot never takes a tap and is not under the cross.** `UNREAD_DOT_CLASS`
  (`NotificationItem.tsx`): `pointer-events-none` at every width; with a mouse the top-right
  corner it always had (`sm:top-4 sm:right-4`); where the dismiss cross is always shown (below
  `sm`, and `sm:pointer-coarse:` on a touch tablet) it sits on the row's left edge, level with
  the icon (`max-sm:top-7 max-sm:left-0.5`, `sm:pointer-coarse:top-8 left-1.5`). It is out of
  flow: the row's height is unchanged.
- **Tests**: `AdminBottomNav.test.tsx` (the short word and the full accessible name in both
  languages, the visible word inside the name, `min-h-12` items, full wording kept in the
  catalogue), `NotificationItem.test.tsx` (the dot's classes).
- **Chromium**: admin at 360 / 390 / 430 (light, dark at 390), FR and EN: every label one line
  at 11 px, none clipped, capsule 58 px, reserve 78; 640 / 820: 62 / 82; 1,024: hidden.
  Notifications as camille and julien at 360 / 390 / 430 / 820 touch / 1280 mouse: dot clear of
  the 32 × 32 px cross, `elementFromPoint` at the cross returns the button, mouse layout as before.
