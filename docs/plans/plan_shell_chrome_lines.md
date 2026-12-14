# Plan — the shell without its lines (2.130.0)

Asked by the owner on 2026-12-14, after 2.129.0 put the top bar and the sidebar
on the page tint: « remove the thin lines under the top bar and sidebar,
analyze and make the ux concrete plan ». Reference: Google's dashboards (Search
Console). Spec: `docs/specs/page_surfaces_spec.md` §3.

## 1. What the lines were doing

A line is not decoration here; each one answers a question, and taking it away
leaves the question open.

| Line | Question it answered | What answers it after |
|---|---|---|
| under the top bar (`border-b`) | « where does the bar end when content scrolls under it? » | The bar **lifts on scroll**: no edge at the top of a page; once `<main>` has scrolled, a soft shadow, and in dark mode — where a shadow barely shows — the bar also goes one tone lighter. Google's and Material's answer. Never a hairline, in either theme. |
| beside the sidebar (`border-r`) | « where does navigation end and the page begin? » | Nothing is needed: the sidebar is a fixed column of rows, the page starts with a title and white cards. Same as the reference. |
| the solid blue row of the current page | « where am I? » | Kept as a question, changed as an answer: without lines the solid block is the heaviest thing on screen. It becomes the **tonal pill** of the reference — pale blue ground, dark blue ink (`tone-info`), label in semibold — which is what the phone's bottom bar already does (`bg-nav-active`, semibold label), and what « Devenir chauffeur » does with `tone-success`. |

## 2. Steps

1. **`use-scroll-chrome.tsx`** — the hook already listens to `<main>`. Add
   `scrolled` (true past 4 px), keyed by the page like `hidden`. The root
   carries `data-lifted`, true only when the page has scrolled **and** the bar
   is shown: a phone's hidden bar is a collapsed box and must cast nothing.
   No second listener.
2. **`CHROME_LIFT`** (the shadow) on `ChromeCollapse`'s outer wrapper, because
   its inner box is `overflow-hidden` and would clip a shadow drawn on
   `<header>`. **`CHROME_BAR`** (the ground: `bg-background`, and
   `bg-popover` in dark mode when lifted) on each `<header>`. Motion-safe
   transitions.
3. **The three headers** (`MainLayout`, `DriverLayout`, `AdminLayout`) — drop
   `border-b border-border`, take `CHROME_BAR`.
4. **`SidebarRail`** — drop `border-r`; `DEFAULT_TONE.active` becomes
   `tone-info font-semibold`.
5. **`VisitorFrame`** (a visitor on `/listing/:id`) — drop its `border-b` and
   give it the same lift. **`GuestRequestFrame`** (`/demande`) — drop its
   `border-b`; its bar scrolls away with the page, so it needs no lift.
6. **A new page starts at its top** — found while checking step 1 in a
   browser, see §3.
7. **Tests** — the hook (lift on, off, never on a hidden bar; a new page at
   its top; a `#fragment` left alone), and `src/__tests__/page-surfaces.test.ts`,
   which pins both owner rules on the source so a later session does not put a
   line or a white page back.
8. **Check** — Chromium, the three shells and the two frames, 390 / 820 /
   1280 px, light and dark, at the top and scrolled: no line at rest or
   scrolled, a lift when scrolled, the current page readable, labels that do
   not wrap once semibold (FR and EN), the collapsed rail, a keyboard focus
   ring, navigation from a scrolled page, a conversation still opening on its
   last message.
9. **Review** — four independent read-only reviewers (CSS, hook logic, UX and
   accessibility, a sweep of everything outside the diff), each finding
   challenged by a verifier before anything is changed.
10. **Release** — 2.130.0 `ux`: CHANGELOG EN/FR, STATUS, version, spec §3,
    CLAUDE.md.

## 3. Found while checking: a page opened from the phone menu showed its middle

Not caused by this change, and made obvious by it: a lifted bar on a page
nobody had scrolled.

- The shells keep one `<main>` scroller across pages. Next resets it only when
  the new page's first node is out of view.
- On a phone a page's loader is a few pixels taller than the screen. The old
  offset clamps to those few pixels, the loader's top is in view, so Next does
  nothing.
- When the loader gives way to content, Chromium's **scroll anchoring** moves
  the scroller back by the height that changed — to exactly where the previous
  page was. Measured: `/admin/users` at 360 px → `/admin/listings` opens at
  339 px; isolated in a plain HTML page, `overflow-anchor: none` makes it stop.
- On a desktop the loader fits, the offset clamps to 0, and anchoring never
  acts at 0 — which is why it was only ever seen on phones.

The fix is one layout effect in the hook: on a change of path, `main.scrollTop
= 0`. In the layout phase, so a page that places itself in a passive effect (a
conversation opening on its last message) still wins; never on the first page
of a visit; never over a `#fragment`, which is Next's to honour. Turning
anchoring off (`overflow-anchor: none`) was the other candidate and was
rejected: anchoring is what keeps a list still while images above it load.

## 4. Not in this change

- The phone's bottom bar: a floating glass capsule with its own shadow; it has
  no line.
- The accent rows (`destructive`, `success`): they keep their own tones.
- Lines *inside* content (table rows, card dividers): they separate data, not
  chrome.
- The site's header (`.lp`): a floating white capsule, already lineless.
- The sign-in screens (`AuthShell`): no top bar.
