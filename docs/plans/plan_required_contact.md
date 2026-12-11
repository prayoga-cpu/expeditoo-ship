# Plan: required contact details (2.124.0)

Spec: `docs/specs/required_contact_spec.md`. Portal row `L1`.

1. Staff read: `userContactDal.getForStaff`, `StaffContactView`,
   `StaffContactCard` (e-mail, address, driver file).
2. `userContactService.adoptPhone`, called from `upsertApplication` and
   `createInHouseDriver`.
3. `required-contact.service.ts` (`status`, `complete`) and
   `GET|PUT /api/users/me/required-contact`.
4. Client: `requiredContactApi`, `useRequiredContact`,
   `RequiredContactDialog`, mounted in `MainLayout` and `DriverLayout`.
5. Catalogues: `profile.requiredContact.*`, five keys under `profile.contact`.
6. Tests (spec §7), `phones_spec.md` amended, release record.

No migration: every column already exists.
