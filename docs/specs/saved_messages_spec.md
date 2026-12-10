# Saved messages (W2)

Nicolas, WhatsApp, 10 December 2026: people type the same first message in
every conversation. They keep a short list of their own and drop one in.

## 1. Behaviour

- Each account has its own list. **Nobody else reads it**, staff included: it
  is drafting material, not a record.
- A button beside the message box opens the list. **Tapping a message puts its
  text in the box and never sends it**; the person edits, then sends as usual.
  If the box already holds text, the saved text is appended after a space.
- From the list a person adds a message, saves what is in the box, edits one,
  or deletes one.
- **Starters.** The first time the list is read, a few ready-made messages are
  written into it: two for everyone (a requester's questions), three more for
  an account holding `carrier` or `driver`. They are ordinary rows afterwards:
  editable, deletable. A deleted starter never comes back, and an account that
  becomes a carrier later receives the carrier starters then.

## 2. Data — `saved_messages` (migration `0051`)

| Column | Type | Note |
|---|---|---|
| `id` | text PK | nanoid |
| `user_id` | text, FK `user` ON DELETE CASCADE | owner |
| `body` | text | 1–1000 characters, trimmed |
| `starter_key` | text, null | which starter this row came from |
| `deleted_at` | timestamp, null | soft delete, so a starter is seeded once |
| `created_at`, `updated_at` | timestamp | |

Unique `(user_id, starter_key)`. At most **30** live rows per account.

## 3. API

All four need a session; the service scopes every read and write to the
viewer, so another account's id answers `SAVED_MESSAGE_NOT_FOUND` (404),
never 403.

| Route | Does | Errors |
|---|---|---|
| `GET /api/saved-messages` | seeds missing starters, returns live rows oldest first | — |
| `POST /api/saved-messages` `{ body }` | adds one | `SAVED_MESSAGE_LIMIT` 409, validation 400 |
| `PATCH /api/saved-messages/:id` `{ body }` | rewrites one | `SAVED_MESSAGE_NOT_FOUND` 404 |
| `DELETE /api/saved-messages/:id` | soft-deletes one | `SAVED_MESSAGE_NOT_FOUND` 404 |

The view is `{ id, body }`. Nothing else crosses the wire.

## 4. What it must never do

- Send a message. The service has no path to `messagesService`.
- Appear in another account's data, an export, or the admin activity page.

## 5. Phone

The list opens as a bottom sheet under 640 px. The message box keeps its
16 px text (iOS zooms under 16). Row targets are at least 44 px.

## 6. Test coverage required

Service: seeding by role, once; a deleted starter stays deleted; the limit;
ownership on patch and delete. DTO: body bounds. UI: a tap fills the box and
does not send; saving the box's text; the list's empty state has an action.
