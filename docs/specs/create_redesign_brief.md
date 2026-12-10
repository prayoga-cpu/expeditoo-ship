# `/create` redesign — the brief (#QUJEPRMT)

Decision 8 of 2026-12-10. Evan asked on 6 December for the form to be redone
« minimal, organised, clear ». That is a direction, not a target; nothing was
built against it. This brief turns it into numbers a build can pass or fail,
measured in Chromium at **390 × 844**, light and dark, on the demo seed, the
phone standard (`~/.claude/MOBILE-UI.md`) applying throughout. Desktop
(`sm` and up) keeps today's layout unless a line below says otherwise.

It is a brief, not a spec: the spec is written from it once the owner has read
the targets, and the build follows the spec.

## 1. What exists (2.118.0)

Four steps — Quoi, Quand, Où, Budget — in one `Card`, with the assistant box
above step 1 and « Comment ça marche » folded above the form. 2.111.0 made
step 1 about 40 % shorter. The form's rules (`jobFormSchema`, `publication.ts`,
`toCreatePayload`) are sound and are **not** part of this redesign.

## 2. Targets

| # | Measure | Target | How it is measured |
|---|---|---|---|
| 1 | Height of each step's content, with its defaults, no error shown | ≤ 1.5 screens (≤ 1 266 px); step « Budget » ≤ 1 screen (≤ 844 px) | `document.querySelector('[data-step]').scrollHeight` |
| 2 | Required answers before « Publier », for one ordinary object between two French towns | ≤ 9 (title, weight, size, pickup day, pickup town + postal code, delivery town + postal code, budget) | counted from the schema, asserted in a test |
| 3 | Taps from an empty form to « Publier » with those answers typed | ≤ 16, the keyboard not counted | a Playwright script that fails above it |
| 4 | Optional fields visible at rest on a step | ≤ 3; the rest behind one « Plus de détails » per step | DOM count of inputs not marked required |
| 5 | Primary action | « Suivant » / « Publier » reachable without scrolling: a bar pinned above the bottom navigation, ≤ 60 px, never over a field in focus | `getBoundingClientRect` inside the viewport at every scroll position |
| 6 | One emphasis per row; one question per row | no row with two bold labels; no two inputs side by side under 390 px except postal code + town and the two time selects | review + a computed-style walk |
| 7 | Text | body 14, hints 12, inputs 16, step title 20; nothing under 12 | computed styles, all text nodes |
| 8 | Progress | the four step names on one line, the current one named in words (« Étape 2 sur 4 — Quand »), tappable back to any step already seen | DOM |
| 9 | Horizontal overflow at 360, 390, 430 px | none | `scrollWidth === clientWidth` |
| 10 | A returning requester | an address from the book fills an end in ≤ 2 taps; the last weight / size are **not** remembered (a new object) | script |

## 3. Kept as it is

- The stored shape and every server rule; drafts; the assistant filling and
  never posting; the photo picker's two inputs; `NumericInput`; the phone field
  of 2.118.0 on the Budget step.
- The order Quoi → Quand → Où → Budget, which the client's own sheet follows.
- No new dependency, no step added. A fifth step for a card went in 2.x and was
  removed for the accept dialog; it does not come back.

## 4. Open to the designer

Whether « Quand » and « Où » swap; whether the assistant box becomes the first
thing on the page for a new visitor only; whether the estimate card moves under
the budget field once the budget is typed. Each is a variant to test against
the targets, not a decision of this brief.

## 5. Order of work

1. Add `data-step` hooks and the measuring script (`scripts/measure-create.mjs`),
   and record today's numbers in this file as the baseline.
2. Write `create_redesign_spec.md` from the targets and the baseline.
3. Build per step, re-measuring; a step ships when its row of §2 passes.

## 6. Baseline (2026-12-10, before the build)

`scripts/measure-create.mjs`, 390 × 844, demo seed: Quoi 1 600 px with 5
optional fields at rest, Quand 970 px with 10, Où 1 286 px with 11 (1 380 px
for a guest), Budget 291 px with none; « Suivant » off-screen on the first
three. The build and its results are in `create_redesign_spec.md`.
