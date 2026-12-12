# Deleting an account: in place, confirmed by e-mail, shown as deleted

Status: built in 2.125.0 (2026-12-12). Portal row `M1`. Migration `0056`.

## 1. What was asked

Nicolas, WhatsApp, 11 December 21:38: « About deleting of the account by admin
or by user, it should be sent a confirmation email about it (and also mentioned
in all parts of website (chat with users and drivers listing)). »

Three things: an e-mail when an account is deleted; deletion by the user as
well as by an admin; and the rest of the site saying the account is deleted.

## 2. What was there, and why it had to change

- An admin's delete removed the `user` row. Every foreign key into `user` is
  `ON DELETE CASCADE` or `SET NULL`, so the **other party's** shipments,
  payments, invoices, reviews and messages went with it. Nothing could then
  say « deleted »: the conversation itself was gone.
- No mail was sent.
- A user could not delete their account: the button opened a `mailto:`.

**An account is now deleted in place.** The row stays, and `user.deleted_at`
(`0056`, nullable, add-only) says when. `usersDal.deleteUser` is no longer
called by any deletion path (its one caller left is the rollback of a failed
in-house driver creation).

## 3. Who may delete, and when it is refused

| Path | Route | Service |
|---|---|---|
| The owner | `DELETE /api/users/me` `{ confirmEmail }` | `accountClosureService.closeOwn` |
| An admin | `DELETE /api/admin/users/:id` | `accountClosureService.closeByAdmin` |

| Refusal | Code | Status |
|---|---|---|
| The typed e-mail is not the account's (owner) | `CONFIRMATION_MISMATCH` | 400 |
| A borrowed session (impersonation) on the owner route | `FORBIDDEN` | 403 |
| The actor is not an admin (admin route) | `NOT_ADMIN` | 403 |
| An admin deleting themselves from the panel | `SELF_DELETE_NOT_ALLOWED` | 400 |
| The target holds `admin` (either path) | `CANNOT_DELETE_ADMIN` | 403 |
| `EXPEDION_SYSTEM_USER_ID` | `CANNOT_DELETE_SYSTEM_USER` | 403 |
| Already deleted | `ACCOUNT_ALREADY_DELETED` | 409 |
| A run under way, in any seat (shipper, carrier, driver) | `ACCOUNT_HAS_LIVE_RUNS` | 409 |
| Unknown account | `USER_NOT_FOUND` | 404 |

A run is under way while its status is `PENDING`, `ASSIGNED`, `PICKED_UP` or
`IN_TRANSIT`. It is asked twice: before anything is cancelled, and again inside
the transaction that writes, so an award landing in between stops the deletion.
The refusal leads somewhere: the owner's dialog links to « Suivi », the admin's
toast names « Expéditions ».

## 4. What a deletion does

1. The account's requests nobody has taken (`draft`, `scheduled`, `open`) are
   cancelled through `listingsService.cancelListing`, so their bidders are told
   as for any cancellation.
2. In one transaction:
   - its pending offers are withdrawn;
   - **erased**: sessions, sign-in methods (`account`), verification rows,
     `user_contact_details`, saved addresses, saved messages, notifications,
     favourites in both directions;
   - the driver file, if any, becomes `deregistered` and its trajets stop being
     discoverable; the file and its documents stay for the runs that name it;
   - the `user` row: `name` « Compte supprimé », first name, last name, pseudo
     and picture null, `email` → `deleted-<id>@deleted.expeditop.invalid`,
     `email_verified` false, `banned` true, `deleted_at` now.
3. **A confirmation e-mail** goes to the address the account had
   (`AccountDeletedEmail`, French): deleted at your request, or by our team;
   what was erased; what is kept and why; who to write to. Its failure is
   logged and does not undo the deletion; the result carries `emailed`.

**Kept**: listings that were awarded, offers, shipments, payments, payouts,
invoices and credit notes (the billed party is frozen on the row), reviews,
messages, roles, the driver file and its KYC documents, the Stripe customer
and Connect account.

**The session cookie.** The session rows are deleted, but Better Auth trusts
its signed cookie cache for five minutes (`session.cookieCache.maxAge`) without
a database read. The owner's dialog signs out after a deletion, which clears
the cookie at once. After an **admin's** deletion, a browser that was signed in
may go on being served for up to five minutes, the same bound as a suspension
(`admin_user_management_spec.md` §2.2).

The address is free again: the same person can sign up anew, as a new account.

## 5. « Mentioned in all parts of the website »

- **Everywhere a name is shown** (offers, runs, reviews, admin tables, driver
  lists, profile) the account now reads « Compte supprimé », because that is
  its stored name. Server-written text is French (gotcha 27).
- **Messages**: the inbox and the thread carry `deletedAt` for the other
  party and name it in the reader's language (`messages.detail.deletedAccount`).
  The thread stays readable; its composer is replaced by « Ce compte a été
  supprimé… » and a way back. Writing to a deleted account is refused on the
  server (`RECIPIENT_ACCOUNT_DELETED`, 409), whatever the client shows.
- **Admin tables** (users and drivers share one mapper): status « Supprimé »;
  impersonating, suspending and deleting such a row answer `ACCOUNT_DELETED`.
- A deleted driver is `deregistered`, so every new-work path already refuses
  them (`mayTakeWork`) and they leave « Transporteurs disponibles ».

## 6. Open, for the owner and the lawyer

- **KYC documents and the driver file are kept.** How long identity documents
  may be retained after deletion is a legal question; nothing purges them.
- **Stripe objects are kept**: the customer (refunds, disputes) and the
  Connect account. A payout already owed stays owed and is still shown to
  staff; an automatic transfer to an active Connect account still goes.
- Message **contents** are kept as written; a message may contain a name.
- The public legal pages do not describe deletion yet (they are stale in
  substance since `/create` returned; STATUS 2.98.0).
- After the owner deletes, the home page shows nothing special: the e-mail is
  the confirmation.

## 7. Test coverage required

- Service: strips and e-mails (self, admin wording); mismatch; borrowed
  session; live run before cancelling anything; live run appearing inside the
  transaction; open requests cancelled as their owner; admin target; already
  deleted; mail failure contained; not an admin; self from the panel; unknown;
  system account.
- Admin service: delegates and never removes the row.
- Messages: a write to a deleted account is refused and stores nothing; the
  three selections carry `deletedAt`.
- Dialog: locked until the e-mail matches; sends `DELETE` with the e-mail and
  leaves with a full load; explains a live run and links to it; generic line.
- Real database: the whole deletion on a seeded account, then the other
  party's thread, the admin table, and a sign-in attempt.
