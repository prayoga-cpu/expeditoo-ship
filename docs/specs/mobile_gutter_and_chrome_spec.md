# Spec — a phone's page margin, and bars that give way to the page (2.102.0)

Trigger, 2026-12-02: « reduce the container margin to the screen… 2 px is
enough, on any page » → « I think 8 px / 4 px, it's too tight, implement what's
best, I refer to common apps such as Instagram » → « the padding on the top
navbar too, align it with the screen… auto-hide the navbar and topbar once the
user scrolls down, scroll up to get navigation ».
Browser proof: `testing/devices/gutter.spec.ts`, `testing/devices/chrome.spec.ts`
(`pnpm test:devices gutter chrome`); unit proof:
`src/components/layouts/__tests__/use-scroll-chrome.test.tsx`.

## 1. The gutter

Before: the shell wrapped every page in `p-4` and most pages added their own
`p-4 sm:p-6` — **about 32 px** a side on a phone, 4 px of content for every
card's own 16 px.

Now, below `sm` (and below `md` for the shell):

| Layer | Value | Where |
|---|---|---|
| Shell wrapper | `p-2` (8 px; 8.5 at the 17 px root) | `MainLayout`, `DriverLayout`, `AdminLayout` |
| Page container | `p-0` | the ~19 `mx-auto … p-4 sm:p-6` containers |
| Bare title + the line after it | +4 px (`padding-inline: 0.25rem`) → 12 px from the edge | `globals.css`, `main :where(h1, h1 + p)` |
| Top bar | `px-2` (8 px), aligned with the cards | the three headers |
| Tab bar | already `px-2` | `FLOATING_NAV_OUTER` |

From `sm`/`md` nothing changed (`sm:p-6`, `md:p-6`). **Why 8 px, not 2 or 4:** 2 px
puts a card's border and its shadow against the bezel and clips on devices with
rounded corners; 8 px is what feed apps leave around a card, and what the tab bar
already used. Text with no container gets 4 px more, because a card carries its
own 16 px of padding and a bare heading has none.

Not changed, on purpose: the auth screens and the marketing pages own their
layout (`AuthShell`, `MarketingPageShell`); card and dialog internals; the chat
thread's own scroller (`MessageDetail`), which has its own bars.

Bleed-to-edge elements that relied on the old 16 px now use the new one:
`JobDetail`'s pinned identity bar and its route carousel (`-mx-2`), the
`Reviews` header. A new full-bleed element must use `-mx-2 … px-2`.

## 2. Bars that give way

Below `lg` only (the sidebar is the navigation from `lg`):

- Scroll **down** more than 10 px past 64 px → the top bar collapses and the tab
  bar slides off. Scroll **up** more than 8 px → both return. At the top
  (≤ 8 px) they are always shown.
- A page with under 200 px of scroll never hides them: with the bar gone the page
  would fit, and the user would have no scroll to bring it back.
- One hook (`useScrollChrome`, `src/components/layouts/use-scroll-chrome.tsx`)
  puts `data-chrome="shown|hidden"` on the shell root, which is
  `group/shell`. The top bar reads it through `ChromeCollapse` (a grid row
  `1fr → 0fr`, nothing measured); the tab bar through `FLOATING_NAV_OUTER`
  (`translate-y-full`). **`BottomNav`, `DriverBottomNav` and `AdminBottomNav`
  needed no change** — a new bar that wants to hide adds the same one class.
- The hook takes a **callback ref** (`mainRef` is a setter): `MainLayout` renders a
  loader instead of `<main>` while the access mode settles, so the element can
  mount after the hook. Call the hook **above** any early return (the first
  version sat below one and crashed React with « rendered more hooks »).
- Collapsing the top bar resizes `<main>`; at the bottom of a page that clamps
  `scrollTop` and fires a scroll event pointing up, which would bring the bar
  back. Events in the 380 ms after a toggle are recorded, not acted on.
- Negative and over-large `scrollTop` (iOS rubber-banding) is clamped.
- The collapsed top bar is `inert`. Focus on a `header` or `nav` element reveals
  the bars; focus on a field in the page does not (typing must not move the
  page). Transitions are `motion-safe:` only.
- Pages that are not a shell scroller — chat threads, whose inner list scrolls —
  never hide anything, by construction.

## 3. Test coverage required

- Unit: starts shown; hides on a real scroll down and returns on 10 px up (not on
  4); never near the top; never on a short page; ignores the collapse's own
  events; does nothing from `lg`; collapsed bar is `inert` and focus on the tab
  bar reveals it.
- Browser, per device (galaxy-s24, small-320, iphone-15, ipad-pro-11,
  desktop-chrome): gutter 6–12 px on ten screens with no sideways scroll;
  bars hidden after scrolling down, back after scrolling up, always present on
  desktop.
- Not covered: a real finger's inertial scroll and iOS Safari's collapsing URL
  bar (Playwright's WebKit is not iOS Safari); check once on a phone.
