# `/create` on a phone — redesign spec (#QUJEPRMT, 2.121.0)

Written from `create_redesign_brief.md` once the owner said to go ahead with
its targets (2026-12-10). The brief holds the ten targets; this file says how
each is met and where the line is drawn. It covers `/create` and the guest
form on `/demande`, items requests. Below `sm` only: from `sm` the form is the
one it was, and a test of the fold asserts its button is not shown there.

## 1. Baseline and result

Chromium, 390 × 844, demo seed, `scripts/measure-create.mjs`.

| Step | Height before | After (signed in / guest) | Optional fields at rest before | After |
|---|---|---|---|---|
| Quoi | 1 600 px | 912 / 826 px | 5 | 1 |
| Quand | 970 px | 840 px | 10 | 0 |
| Où | 1 286 px (address book) · 1 380 px (guest) | 620 / 1 076 px | 11 | 2 |
| Budget | 291 px | 291 px | 0 | 0 |

« Suivant » was off-screen on three steps of four; it is in view on all four.
Taps from an empty form to « Publier »: 8 with an address book, 12 as a guest
(target ≤ 16). No overflow at 360, 390 or 430 px; no text under 12 px; no
input under 16 px.

## 2. What did not change

The stored shape, `jobFormSchema`, `publication.ts`, `toCreatePayload`, the
order Quoi → Quand → Où → Budget, drafts, the assistant, the photo picker,
`NumericInput`, the phone field of 2.118.0. No field was removed: everything
folded is still in the form, in its place.

## 3. Rules

### 3.1 Required answers
Nine for an ordinary object between two French towns: the item, its weight,
its size, a postal code and a town at each end (the town is looked up from the
code when the box is left), and a budget. The dates open on a flexible window
that is already valid, and each end opens on « Maison ». The measuring script
types exactly these and fails above sixteen taps.

### 3.2 One « Plus de détails » per step
`MoreDetails.tsx`: `useDetails(held)`, `folded(details)`, `Folded`,
`DetailsToggle`. A folded field keeps its place and gets `max-sm:hidden`; the
button is `sm:hidden`. Nothing is rendered twice.

| Step | Folded on a phone |
|---|---|
| Quoi | description, fragile (and its note), loading help, packaging, the stock illustration |
| Quand | the exact hours at each end |
| Où | the country (France unless said), a floor that is not required, the access note, the contact on site, « enregistrer cette adresse », the clearance height |
| Budget | nothing |

**`held` opens the fold without a tap** whenever a folded field holds an
answer or an error: a resumed draft, the assistant, a refusal from « Suivant ».
A field that is required is never folded — a link's note is required, so a
link opens the fold; an apartment's floor is required, so it stays at rest.
A new folded field must be added to its step's `held` expression.

### 3.3 The action bar
Below `lg` the row of buttons is `sticky` at `var(--pinned-bottom, var(--bottom-bar-reserve))`
(`MainLayout`'s padded `<main>` sets `--pinned-bottom: 0px`, since a sticky box is pinned to the padded edge; 2.130.1), on one
line: the way back is an arrow (named « Retour » for a screen reader), the
draft is « Brouillon » (named « Enregistrer le brouillon »), the primary
action carries `data-primary-action`. The draft and the primary action are
the same size (2.130.1, the client on 2026-12-15): below `sm` each takes half
of what the arrow leaves, from `sm` each is at least `12rem` wide. `GuestRequestFrame` sets the reserve to
the safe-area inset, since `/demande` has no bottom navigation. Sticky, not
fixed: it scrolls with `<main>` in the app shell and with the document on
`/demande`, and it is never laid over the keyboard's field by a transform.

**2.131.0.** The row is the `PinnedActions` primitive (`src/components/ui/pinned-actions.tsx`), shared with the
driver application, the vehicle form and the address form. While the bottom menu is hidden (`data-chrome=hidden`)
it drops by `--pinned-drop`, which the shells set to the reserve with their padding, so it rests on the screen's
edge with the safe-area inset under its buttons. A form with a pinned row needs no other rule.

### 3.4 Progress
The stepper's circles go back to any earlier step (`onStepClick`), and a line
under them says « Étape 2 sur 4 — Quand » (`create.progress`, `aria-live`).

### 3.5 What counts as a field
The script counts an input, a text area, a select, a switch or a checkbox; a
group of boxes (the seven weekdays) is one question. The map's search box is a
way to fill the address, not an answer (`data-helper`). A field is required
when its label carries the mark, or it says so (`aria-required`,
`data-required`): the two dates and the weekdays are answers the schema
refuses to go without, and say so.

## 4. Decided against

- Swapping « Quand » and « Où », or moving the estimate under the budget: the
  targets pass without either, and the client's sheet follows today's order.
- Remembering the last weight or size: a new request is a new object.
- Folding anything on a desktop.
- The move form (`?type=moving`) keeps its own fields; it shares the bar, the
  progress line and the « Où » and « Quand » folds.

## 5. Also fixed

- The map's credit opened by default and covered a phone's whole map; it is
  folded at rest, as on the home page.
- The map's hint pills were 11 px; they are 12.

## 6. Test coverage

- `MoreDetails.test.tsx` — folded until asked, open when held, a phone control.
- `scripts/measure-create.mjs` — the ten targets, signed in and `GUEST=1`.
  Run it against a local build over the demo seed before changing a step.
