# Page surfaces — a tinted page, lighter cards (2.129.0)

Asked by the owner on 2026-12-14, with a screenshot of Google Search Console
beside `/changelog`: « don't use the blank white on the light or pure black on
the dark mode ». The reference is Google's dashboards: the page is a soft
blue-grey and the content sits on it in white cards.

## 1. Rule

- **The page is never pure white, and never black.** A card is one step
  lighter than the page in both themes, so it is separated by its ground and
  not only by a hairline.
- Decided in tokens (`src/app/globals.css`), never screen by screen. No
  component names a page colour.

## 2. Values

Source of truth is `oklch`; the hex is what it resolves to.

| Token | Light | Dark |
|---|---|---|
| `--background` | `oklch(0.965 0.008 250)` `#F0F4F9` | `oklch(0.19 0.006 250)` `#121416` |
| `--card` | `oklch(1 0 0)` `#FFFFFF` (unchanged) | `oklch(0.235 0.008 250)` `#1B1E22` |
| `--popover` | `#FFFFFF` (unchanged) | `oklch(0.255 0.008 250)` `#202327` |
| `--muted` | `oklch(0.93 0.008 250)` `#E4E8ED` | unchanged |
| `--muted-foreground` | `oklch(0.5 0.02 250)` `#5B646F` | unchanged |
| `--border` | `oklch(0.895 0.006 250)` `#D9DDE0` | `oklch(0.32 0.01 250)` `#2F3338` |
| `--input` | unchanged | `oklch(0.28 0.012 250)` `#25292F` |

`--muted`, `--border` and `--muted-foreground` moved with the page: on a tinted
page the old `--muted` (0.95) was the page's own colour, and secondary text
has to keep 4.5:1 on the page (5.4:1) and on `--muted` (4.9:1).

The site's inner pages (`.lp`: changelog, help, legal, guides) follow:
`--lp-bg` `#f0f4f9` / `#121416`, `--lp-bg2` `#ffffff` / `#1b1e22`, with the
header glass, glow, input and stripe grounds derived from the same two. The
install splash (`manifest.ts` `background_color`) is `#f0f4f9`.

## 3. The shell chrome (2.130.0)

Asked by the owner the same day: the top bar and the sidebar tinted like the
page (2.129.0), then « remove the thin lines under the top bar and sidebar »
(2.130.0). Plan and analysis: `docs/plans/plan_shell_chrome_lines.md`.

### 3.1 No lines; the bar lifts

- The top bar of the three shells (`MainLayout`, `DriverLayout`,
  `AdminLayout`) and of `VisitorFrame` is `CHROME_BAR`: `bg-background`, the
  page's own tint. The sidebar (`SidebarRail`) is `bg-background` too. White
  cards are the only white on screen.
- **No `border-b` under a top bar and no `border-r` beside the sidebar**, in
  any frame, at any width, in either theme. `GuestRequestFrame` (`/demande`)
  has no line either; its bar scrolls away with the page.
- What replaces the line under the bar is a **lift**, shown only while content
  is under the bar:
  - `useScrollChrome` says `scrolled` once `<main>` is past 4 px, and the shell
    root carries `data-lifted="true"` when the page has scrolled **and** the
    bar is shown. A phone's hidden bar is never lifted.
  - `CHROME_LIFT` (on `ChromeCollapse`'s outer wrapper, which is not clipped)
    is a soft shadow. `CHROME_BAR` takes `bg-popover` in dark mode when lifted,
    because a shadow barely shows on a dark page: the bar is then one tone
    above a card, so it reads against the page and against a card under it.
  - Never a hairline: a `0 1px 0 <colour>` shadow is a line by another name.
  - `VisitorFrame`'s bar does not hide, so it sets `data-lifted` from
    `scrolled` alone.
- Transitions are `motion-safe` only.

### 3.2 The current page

The sidebar's current row is a **tonal pill**: `tone-info` (pale blue ground,
dark blue ink; ≥ 4.5:1 in both themes) with the label in semibold. Not a solid
`bg-primary` block: with no lines left it was the heaviest thing on screen. The
phone's bottom bar already marks its current item the same way
(`bg-nav-active`, semibold). The accent rows keep their own tones
(`tone-success`, `bg-destructive`).

### 3.3 A new page starts at its top

On a change of path the hook sets `main.scrollTop = 0`, in the layout phase.
Without it a page opened from the phone menu could show its middle: the old
offset survived a loader a few pixels taller than the screen, and Chromium's
scroll anchoring restored it when content replaced the loader (plan §3).

- Not on the first page of a visit.
- Not when the URL carries a `#fragment`: that scroll is Next's.
- A page that places itself in a passive effect (a conversation opening on its
  last message) runs after it and wins.
- A change of query string only is not a new page and is left alone.

## 4. What does not change

- The home page (`.home`, `landing.module.css`): its dark look is deep navy on
  purpose and its light sections already alternate white and `#f3f6fb`.
- Status tones, the primary and every foreground.
- This is a legibility and colour change, so it applies at every width.

## 5. Checks

- Chromium at 390 px and 1280 px, light and dark, on the demo seed: a list
  screen, a form, `/changelog`, and each of the three shells (also at 820 px,
  where the sidebar is hidden and the bottom bar shows).
- For §3: each shell and frame at the top (no line, no shadow) and scrolled
  (a lift, no line), the current row's ink on its pill, sidebar labels not
  wrapping once semibold in FR and EN, a page reached from a scrolled one
  opening at its top, a conversation opening on its last message.
- `src/__tests__/page-surfaces.test.ts` pins §1 and §3 on the source.
- Secondary text ≥ 4.5:1 on the page, on a card and on `--muted`.
- `ROADMAP.md` §7's hex table agrees with the tokens.
