# Required contact details: a phone and an address for every account

Status: built in 2.124.0 (2026-12-11). Portal row `L1`.

## 1. What was asked

Nicolas, WhatsApp, 11 December, with a photo of an account's « Coordonnées
personnelles » card in the admin showing « Téléphone : Non renseigné »:
« a driver tried to register yesterday as particular driver. Driver's number
phone must be filled necessary. We need also an email and address. »

The owner, the same day: « email, address, and phone is required. If registered
but hasn't filled, make condition to popup filled that's required to continue. »

What had happened: the person created an account and never saved a driver
file. The driver application already requires a phone and an address
(`upsertCarrierSchema`, both kinds), but an account alone carried neither, and
the staff card read only `user_contact_details`, so it showed no e-mail, no
address and nothing of a driver file even when one existed.

**This amends `phones_spec.md` §1** (decision of 10 December: the phone is
asked at the first publication, not at sign-up). The phone is now asked of
every account at its first page of the app. `PHONE_REQUIRED` on publication
stays as the server-side backstop.

## 2. The rule

An account is **complete** when it has:

- a phone: `user_contact_details.phone`, or its driver file's `contact_phone`;
- an address: one saved address (`addresses`), or its driver file's address.

The e-mail is the account itself and is never missing.

Not asked:

- staff (`admin`, `operator`, `support`, `finance`);
- a borrowed session (impersonation). The answer is « complete » and nothing
  is read: the popup is the owner's to answer, and a borrowed session never
  writes by itself.

## 3. API

`GET /api/users/me/required-contact` → `{ complete, missing: { phone, address } }`.

`PUT /api/users/me/required-contact` with
`{ phone?, address?: { street, zip, city, country } }` (strict; no other field).

- A missing part left out of the answer → `REQUIRED_CONTACT_MISSING` (400),
  nothing written.
- **It never overwrites.** A part the account already has is ignored, so this
  is not a second way to edit a phone or add addresses.
- The phone is validated as everywhere else (`isValidPhoneNumber`, FR default,
  E.164 from `PhoneInput`). Street ≥ 3 characters, postal code ≥ 2, town ≥ 1.
- The address is stored as a saved address named `home`, default, usable at
  either end, so it shows on the profile and fills `/create` like any other.
  It has no pin; `/create` already handles a saved address without one.

Errors are `UserContactError`, already translated by `handleError`.

## 4. The dialog

`RequiredContactDialog`, mounted once in `MainLayout` (the user and carrier
segments) and `DriverLayout`. Not in `AdminLayout`, not in `VisitorFrame`, not
on the public site, not on `/demande` (a guest has no account yet; they meet
the dialog at their first page of the app after signing up).

- It cannot be closed: no close button, Escape and outside clicks ignored.
- Only the missing fields are shown. Inputs are 16 px (iOS zoom).
- « Se déconnecter » is the one way out other than answering (gotcha 24: no
  dead ends).
- **It never opens on a guess.** While the status loads, or if the read fails,
  nothing is shown: a blocking dialog that appears because of a network error
  would lock people out of the app.
- After a save the status cache is set from the answer, and the contact and
  address caches are invalidated.

Every existing account without a phone or an address meets the dialog at its
next visit. That is the owner's instruction, and it is said in the changelog.

## 5. What staff read

`GET /api/admin/users/:id/contact` (`userContactService.getForStaff`) now also
returns `email`, `driverFile` (`status`, `kind`, `phone`, `address`, or null)
and `savedAddress` (the default, else the most recent, or null).
`StaffContactCard` shows E-mail, Adresse (driver file first, then the saved
address, else « Non renseigné »), Dossier chauffeur (kind · status, or « Aucun
dossier déposé »), and the file's phone when it differs from the account's.

A driver file's phone is copied to the account when the account has none
(`userContactService.adoptPhone`, from `upsertApplication` and
`createInHouseDriver`). It never overwrites, and its failure is contained so
it cannot lose a saved application.

## 6. Privacy

Unchanged. The phone and address stay readable by the owner and staff; the
counterpart of a **paid** run reads the phone through `shipmentContactService`
only (`phones_spec.md` §3). No listing, offer, shipment or message projection
gains a field.

## 7. Test coverage required

- Service: both missing; only one missing; a driver file counts; a saved
  address counts; staff not asked; a borrowed session not asked and nothing
  read; account gone; save writes phone and a default `home` address; partial
  answer refused with nothing written; no overwrite; invalid phone; invalid
  address; an extra field refused.
- Dialog: asks for both and cannot be closed; asks only for what is missing;
  hidden for a complete account; hidden when the read fails; an empty answer
  refused on the spot; a save sends the right body, defaults the country and
  closes; sign-out is offered.
- Staff read: e-mail; no file and no address; file phone and address; saved
  address; `adoptPhone` copies, never overwrites, contains its failure.
- Chromium, 390 px, light and dark: the dialog fits, nothing overflows, the
  country picker of the phone field opens inside it, and saving lets the page
  through.
