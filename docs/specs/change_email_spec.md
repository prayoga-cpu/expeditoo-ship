# Changing the e-mail address of an account (V3)

Status: built in 2.128.0 (client, 13 Dec: « change the e-mail address »).

## 1. Rule

A code goes to the **new** address and the change happens only when it is typed: that proves the new inbox is the asker's. The **old** address is told twice (when the change is asked, and when it happens): the old inbox is the one an attacker holding a stolen session does not control. One pending change per account; asking again replaces the code.

Not Better Auth's `changeEmail` (it mails a link to the old address and the app already has a code screen).

## 2. Endpoints

- `POST /api/users/me/email/request` `{ newEmail }` — 5 an hour. Refuses: a borrowed session (`BORROWED_SESSION` 403), the same address (`SAME_EMAIL`), a Google-only account with no password (`GOOGLE_ONLY`), an address already used (`EMAIL_TAKEN`). Stores `{hash, attempts, email}` in `verification` under `email-change-code:<userId>` (hashed, 6 digits, `EMAIL_VERIFICATION_TTL_SECONDS`); a failed send restores the previous code or removes the new one (`SEND_FAILED`).
- `POST /api/users/me/email/confirm` `{ newEmail, code }` — 20 an hour. `CODE_EXPIRED`, `INVALID_CODE`, `TOO_MANY_ATTEMPTS` (5 wrong tries burn the code). Success: email updated, `emailVerified: true`, **every other session deleted**, the old address is mailed.

`ChangeEmailError` is registered in `handleError`.

## 3. UI

`ChangeEmailCard` on `/profile` under the contact section: address → code → done. Error text is picked by the server's `code` (`profile.email.errors.*`).

## 4. Tests

`change-email.service.test.ts` (15): each refusal, the hash, the attempt limit, a failed send, the notices to the old address, other sessions signed out.
