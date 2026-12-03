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
