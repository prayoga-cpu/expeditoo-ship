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

## 3. The shell chrome

The top bar and the sidebar of the three shells (`MainLayout`, `DriverLayout`,
`AdminLayout`, `SidebarRail`) are `bg-background`: the same tint as the page,
as on Google's dashboards, so the white cards are the only white on screen.
Their hairlines stay (`border-b`, `border-r`): content scrolls under a sticky
bar and needs an edge. The phone's floating bottom bar was already the page
colour behind glass.

## 4. What does not change

- The home page (`.home`, `landing.module.css`): its dark look is deep navy on
  purpose and its light sections already alternate white and `#f3f6fb`.
- Status tones, the primary and every foreground.
- This is a legibility and colour change, so it applies at every width.

## 5. Checks

- Chromium at 390 px and 1280 px, light and dark, on the demo seed: a list
  screen, a form, `/changelog`, and each of the three shells (also at 820 px,
  where the sidebar is hidden and the bottom bar shows).
- Secondary text ≥ 4.5:1 on the page, on a card and on `--muted`.
- `ROADMAP.md` §7's hex table agrees with the tokens.
