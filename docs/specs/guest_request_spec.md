# Guest request — fill the form first, create the account at « Publier »

**Status:** built in 2.120.0. **Source:** the client's points C16 (« inscription à la fin de la demande de transport »), C8
(size and weight as lists on the home form) and C7 (photos on the home form), 1 December 2026; decision 4 of 10 December.

## 1. What changes

| Before | After |
|---|---|
| `/create` signed out → redirected to sign in, then back | `/create` signed out → redirected to **`/demande`**, the same form on a public page |
| The account comes first | The account is asked for on the last step, by « Créer mon compte et publier » |
| The home card carries title, two towns, a date | It also carries a weight and a size, as two lists |

**`/demande` is its own page, outside the app's shell** (`src/app/demande`, `GuestRequestFrame`): the first build rendered
the guest form inside `MainLayout`, whose bottom bar, bell and menus all lead to pages a visitor cannot open — seen in
Chromium and moved the same day. The frame is the brand, a link home and « Déjà un compte ? Se connecter ». Someone signed
in who opens `/demande` is sent to `/create`; both hops keep the kind and the checked prefill (`requestPath`).

A **draft** (`?draft=`) and the **assistant** (`?assistant=1`) still need a session and still take the sign-in round trip:
a draft lives in an account, and an assistant reading is a paid call.

## 2. What a guest's form does not do

Nothing that needs a session runs (`useJobForm({ guest: true })`):

- no address book (`useAddressBook(false)`), and a ticked « Enregistrer cette adresse » is kept, not sent;
- no phone lookup (`useRequesterPhone(false)`);
- **no photo** — an upload is stored against an account. The What step says photos come once the account exists;
- no assistant box, no « Enregistrer le brouillon ».

The price estimate still works: it already swallowed a refusal.

## 3. « Créer mon compte et publier »

1. The whole schema runs, then the publication checks — the same as for anyone. A request that could not go live is
   refused **before** the visitor is sent to create an account.
2. `keepGuestRequest` writes `{ at, values, timing }` to `localStorage` under `expeditop.guest-request.v1`. `photos` is
   always written `[]`. If the device refuses (private mode, full), a toast says so and the form stays.
3. The visitor goes to `/signup?callbackUrl=%2Fcreate`.

**Nothing reaches the server before the account exists.** There is no guest listing, no anonymous draft row and no new
unauthenticated write: `POST /api/listings` is unchanged.

## 4. Coming back

- `signUp` carries `callbackUrl` to `/verify-email`, which already carries it to sign-in, which lands on `/create`.
- `/create`, signed in, with no draft, renders `StartRequestForm`. After mount it calls `takeGuestRequest`:
  the copy is **removed as it is read**, dropped when older than 7 days, dated in the future, or unreadable.
- A copy found remounts the form from it (`useJobForm({ restored })`), on the Budget step, with a toast inviting the
  person to add photos and publish. From here it is an ordinary new request: phone asked at first publication
  (`phones_spec.md`), saved addresses written at « Publier ».
- The restore does not depend on the callback: verifying from another tab, or signing in a day later, restores it the
  next time `/create` opens on that device.

`restored` reuses the `ResumedForm` shape a draft uses, so every step counts as reached — but it is **not** a draft:
no id, `isResuming` false, `POST /api/listings` rather than a draft `PUT`.

## 5. The home card (C8, C7)

Two `<select>`s, `weight` and `size`, in the request form's own vocabulary (`create.what.weightBrackets`,
`sizePresets`). `parseRequestPrefill` keeps an id from the closed list and drops anything else; « Plus de 1 t » is not
offered because it needs a figure. A value carried in is marked as chosen by hand, so a title suggestion does not
replace it. **C7 is closed without a file box on the card**: a file cannot ride a GET link and has nowhere to live
before an account; photos are asked in the form, once signed in.

## 6. Privacy

The kept copy holds what the visitor typed, addresses included, on their own device, for at most 7 days, and is erased
on first read. It is never sent anywhere but through the ordinary `POST /api/listings` of the account that reads it.

## 7. Test coverage

- `guest-request.test.ts` — round trip, single read, no photo, expiry, four unreadable shapes, storage refusal.
- `create/__tests__/page.test.tsx` — guest form signed out; draft and assistant still redirect; prefill to both forms.
- `prefill.test.tsx` — weight and size kept or dropped; `over1000` refused.
- `useAuthActions.test.ts` — `signUp` carries the callback.
- `demande/__tests__/page.test.tsx` — the guest form for a visitor; a session is sent to `/create` with its values.
- **Walked in Chromium, 390 px, on the demo seed (10 Dec):** home card with weight and size → `/demande` prefilled →
  four steps → « Créer mon compte et publier » → sign-up → verify screen carrying `callbackUrl` → (address confirmed in
  the database) → sign-in → `/create` restored on Budget with the toast, the kept copy gone → phone asked → published.
  **Not walked:** the 6-digit code itself (no mail leaves a laptop), and a real phone.
