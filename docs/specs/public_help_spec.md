# Spec: the public help centre, and what a visitor is shown (2.122.1)

Supersedes `help_page_spec.md` §2 for the URL `/help`. Owner's report, 2026-12-10: « the help centre isn't
supposed to be inside the login ».

## 1. What was wrong

`/help` was a page of the app (`(app)/(main)/help`). The home page's FAQ, the site menu, the footer, the sitemap
and `llms.txt` all link to it, and the proxy did not protect it — so a visitor arriving from the site was shown the
app's shell: sidebar, bell, messages, bottom bar, every one of them leading to sign-in. Someone signed in who
clicked « Centre d'aide » on the site left the site for the app.

## 2. `/help` is a page of the site

- Route: `src/app/(marketing)/help/`, in `MarketingPageShell`. Same canonical, same title, still in the sitemap.
- Seven questions from `HELP_CENTRE_ITEMS` (`src/features/marketing/faq-items.ts`): the home page's six and
  « contacter un transporteur ». The text is read from `help.faq.*` and `marketing.faq.*`, so the three pages cannot
  drift. `FAQPage` structured data marks up exactly the questions printed, in order.
- The answers are `<details>`: in the server's HTML, open without a script.
- Two cards: « Nous écrire » (`/contact`, and the support mailbox) and « Vous avez un compte ? » →
  `/profile/help`.
- **Nothing on it needs a session.** No request card, no chat button, no phone number.
- It is the same page signed in or out. It never redirects.

## 3. The app's help is `/profile/help`

- The old page, moved: the « J'ai une demande » card, the mailbox, the five questions, the support chat. Behind the
  proxy (`/profile`), so a visitor is sent to sign in and comes back to it (`callbackUrl`).
- The profile's « Contact & Aide » link points there. `/driver/help` is unchanged.
- It carries no structured data and no canonical: `/profile` is in `PRIVATE_PATHS`.

## 4. Every door a visitor can reach

| A visitor opens | They get |
|---|---|
| `/help`, `/contact`, the site's pages | the page, in the site's frame |
| `/create` | `/demande` (guest_request_spec.md); `/create?assistant=1` → sign in, then back |
| `/listing/:id` (linked from the home page) | the job, in `VisitorFrame`: the brand, « Se connecter », « Créer un compte » — both coming back to that job. Never the app's shell |
| `/listings/me`, `/driver/*` | sign in, then back. **Both drew the shell before**: they are now in the proxy's `protectedRoutes` |
| any other app page | sign in, then back (unchanged) |

`(main)/layout.tsx` decides on the server: no session → `VisitorFrame`, otherwise `MainLayout`. The shell is never
drawn first and swapped. `VisitorFrame`'s `<main>` scrolls and is `relative`, like the shells' (CLAUDE.md gotcha 14).

## 5. Tests

- `proxy.test.ts`: a visitor on `/listings/me`, `/driver/help`, `/profile/help` goes to `/signin` with the path as
  `callbackUrl`; `/help`, `/contact`, `/demande`, `/listing/:id`, `/` pass without a session read.
- `help-contacts.test.tsx`: the public page prints what it marks up, seven questions covering the app's five; it has
  no button, no request card, no `tel:`, and links `/contact`, the mailbox and `/profile/help`.
- `VisitorFrame.test.tsx`: three links only; `<main>` is the positioned scroller.
- Browser (Chromium, demo seed, 1280 and 390, light and dark): every link on `/`, `/help`, `/contact`,
  `/devenir-transporteur` followed signed out — none lands in the shell.
