# A rating of the app (W1)

Nicolas, WhatsApp, 10 December 2026: « une rubrique pour que les utilisateurs
laissent un avis sur l'application ». Decided on 10 December: **private**.
The team reads it; nothing is published, so no consent or moderation flow.

## 1. Behaviour

- The feedback dialog (« Envoyer un retour ») gains a third use: on type
  **Avis** (`general`), five stars are shown above the text. The rating is
  optional; with a rating the text may be left empty.
- `/help` and `/driver/help` gain « Donner mon avis sur l'application », which
  opens the dialog on that type.
- `/admin/feedback` shows each ticket's stars and, above the queue, the
  average and the number of ratings.

## 2. Data

`feedback_tickets.rating smallint NULL CHECK (rating BETWEEN 1 AND 5)`
(migration `0051`). Only a `general` ticket may carry one: the DTO refuses a
rating on `bug` or `idea` (`RATING_ONLY_ON_REVIEW`).

`description` stays `NOT NULL`; a rating with no text stores `''`.

## 3. Not built, on purpose

- No public display, no testimonial block (never invent one: `blog_guides_spec.md`).
- No store prompt. Google Play forbids asking a question before its review
  sheet, so a « rate us on the store » step would have to be unconditional;
  it waits for the Android release.

## 4. Test coverage required

DTO: bounds, rating only on `general`, empty text allowed only with a rating.
Service: the rating is stored and returned to staff. Console: average shown.
