# Plan: Nicolas's two points of the night of 11 December (2.125.0)

Specs: `docs/specs/account_deletion_spec.md` (M1),
`docs/specs/delivery_calendar_spec.md` (M2).

## M1 — deleting an account
1. `0056_account_closure.sql`: `user.deleted_at`; journal; schema.
2. `account-closure.dal.ts` (reads, `strip`) and `account-closure.service.ts`
   (`closeOwn`, `closeByAdmin`); `AccountClosureError` in `handleError`.
3. `AccountDeletedEmail` and `emailService.sendAccountDeletedEmail`.
4. Routes: `DELETE /api/users/me`; the admin route delegates.
5. `account-policy.ts`: `ACCOUNT_DELETED` on impersonate, suspend, delete.
6. Messages: `deletedAt` in the three selections, `RECIPIENT_ACCOUNT_DELETED`,
   the closed composer.
7. Admin tables: status « Supprimé »; the dialog's copy.
8. `DeleteAccountDialog` in settings.

## M2 — calendar
1. `shipmentsDal.getForUserBetween`, `shipmentService.getCalendar`,
   `GET /api/shipments/calendar`.
2. `deliveries/calendar.ts` (pure), `useDeliveryCalendar`,
   `DeliveriesCalendar`, the third tab.

Then: tests per the specs, release record, gates, a real-database browser check.
