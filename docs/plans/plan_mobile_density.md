# Plan — mobile density (2.108.0)

Spec: `docs/specs/mobile_density_spec.md`.

1. **Root size.** Delete the 106.25 % rule and the 5.5 rem reserve override from
   `globals.css`; rewrite `root-font-size.test.ts` to pin the new truth.
2. **Primitives.** `Card` (`py-3 gap-3`, header / content / footer `px-3`, from `sm` the old
   values). Sweep `<Card className="… p-4 sm:p-5">` across `src/features/app` to
   `p-3 sm:p-…` (`p-5` → `p-3 sm:p-5`, `p-4` → `p-3 sm:p-4`).
3. **Titles.** `h1`/`h2` `text-2xl` → `text-xl sm:text-2xl` in the app screens (auth pages
   left alone).
4. **Bottom bar.** `FloatingNav`: `min-h-12`, label `text-[11px]`; fix its tests.
5. **« Mes offres »** rebuilt as compact rows (spec §4).
6. **Lists.** `MyRequestsPanel`, `DeliveryCard`, `JobCard` padding follows step 2; `JobCard`
   and `MyRequestsPanel` read for stacked-line excess afterwards.
7. **Gates, one at a time:** `tsc`, the affected Vitest suites, lint on touched files.
   Release 2.108.0 (`CHANGELOG.md`, `CHANGELOG.fr.md`, `STATUS.md`, `package.json`,
   `version.ts`). A look on a phone in Chromium at 360 / 390 / 430, light and dark, is the
   last step and is **not** done by the unit tests.

## 2.111.0 — pass 1 (spec §9)

1. **Measure first**, on a build of 6b25331 and the demo seed: every `[data-slot=card]` on
   the signed-in screens of three roles at 390 px (distance from the border to the first
   content), each block of the four `/create` steps for both kinds, the bar's capsule and the
   clearance of the last item at 360 / 390 / 430. Card styles at 640 / 820 / 1280 kept for the
   `sm`+ comparison.
2. **Cards.** `card.tsx`: emit `sm:gap-6` / `sm:py-6` / `sm:px-6` only for what the caller
   left unsized; then the doubled-padding sites (`px-3 py-0 sm:p-…`). Pin both in
   `card.test.tsx`. Prove `sm`+ against a build of the pre-2.108.0 commit, not only 2.110.0.
3. **`/create`.** The assistant as a CSS disclosure below `sm`; chips for weight and size with
   the chosen example under the grid; toggle rows, dropzone, When, Where and Budget blocks
   tightened below `sm` only. Walk all four steps of both kinds as camille and save a draft.
4. **Bottom bar.** `useBottomBarHeight` in `FloatingNav` and `AdminBottomNav`;
   `--bottom-bar-reserve` in `globals.css`; the three shells and the impersonation banner use
   it; rewrite `bottom-bar-safe-area.test.ts` and `root-font-size.test.ts`.
5. **Release 2.111.0** in the five places; `pnpm changelog:check`.
6. **Gates**, one at a time: `tsc`, the full Vitest run (background, JSON), eslint on the
   changed files, `pnpm build`, `tsc` again. Commit on `finish/mobile-density`, not pushed.
7. Pass 2 (edge-to-edge phone lists) follows on the same branch and extends §9 and 2.111.0.
