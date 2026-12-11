# Phones: asked at the first publication, shown once the job is paid

> **Amended on 2026-12-11 (2.124.0, `required_contact_spec.md`).** §1 below asks
> for the phone at the first publication. Since 2.124.0 a phone and an address
> are asked of every account at its first page of the app, by a dialog that
> must be answered to continue. `PHONE_REQUIRED` stays as the server-side
> backstop on publication.

Decision of 2026-12-10 on U1 = C13, C14 and U8 (STATUS.md §2). Amends
`client_feedback_2026_10_spec.md` §7b, which kept every phone to its owner and
staff.

## 1. Asked at the first publication, not at sign-up

The client asked for phones to be mandatory on the sign-up form. A Google
sign-up never sees that form, and a visitor asked for a phone before they have
done anything leaves. The phone is asked where it starts to matter.

- **Requester.** `createListing` and `saveDraft` answer `PHONE_REQUIRED` (409)
  when `publish` is true and the account has no `user_contact_details.phone`.
  A draft is never refused. The system account that owns escalated jobs is
  exempt. `/create` shows « Votre téléphone » on the Budget step only while the
  account has none; « Publier » saves it (`PUT /api/users/me/contact`) and then
  posts; « Enregistrer le brouillon » ignores it. The rule is not in
  `jobFormSchema` (gotcha 15 is about dates, but the reason is the same: the
  schema also runs for a draft).
- **Carrier.** Nothing to add: `carriers.contact_phone` is `NOT NULL`, so an
  approved carrier has a phone before the first bid.
- Existing accounts are asked at their next publication. Nothing is backfilled.

## 2. A second phone for the person to contact (C14)

`user_contact_details.relative_phone_2` (`0053`, nullable). Same validation,
same readers as `relative_phone`: the owner and staff. Never a counterpart.

## 3. Each side reads the other's phone once the job is awarded and paid (U8)

`GET /api/shipments/:id/contact` → `shipmentContactService.forViewer`.

| Viewer | Reads | From |
|---|---|---|
| the requester | the carrier's phone | `carriers.contact_phone` |
| the carrier, or the driver doing the run | the requester's phone, **direct jobs only** | `user_contact_details.phone` |
| staff, anyone else | `FORBIDDEN` (staff have the admin screens) | — |

- Only while a payment for **this shipment** is `captured` and the run is not
  `CANCELLED`. Before payment: `{ available: false, reason: "not_paid" }`.
  After a cancellation or a withdrawal the phone is gone again.
- An escalated job answers `not_applicable` to the carrier: its owner is a
  system account, and the on-site contacts are already on the run.
- The relative's name and phones never leave through this door.
- It is its own read. No shipment, listing, offer or message projection gains
  a phone; `DRIVER_PARTY_FIELDS` stays id / name / image.
- Messaging never closed (U8's second half): the composer has no status check.

## 4. Test coverage required

- `listingsService`: publish without a phone → `PHONE_REQUIRED`; a draft
  without one is saved; the system account is exempt; `saveDraft` the same.
- `shipmentContactService`: each row of §3; not paid; cancelled; no number on
  file; a stranger and staff are refused; the relative's fields are never in
  the answer.
- DTO: `relativePhone2` validated as a phone.
- The three new queries and `0053` run once on a real database.
