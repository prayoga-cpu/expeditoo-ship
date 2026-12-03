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
