# Specification: Historique du dossier chauffeur

**Date:** 2026-12-14 · **Release:** 2.127.0 · **Client row:** C18 (history of a file's changes).

---

## 1. Overview

Every transition of a driver's file and every change to its identifying details is an event the
admin can read on the account's activity page, « Dossier » tab. It answers « who did what to this
file, and when » without anyone reconstructing it from the status column.

## 2. What is recorded

`carrier_file_events` (migration `0059`): `id`, `carrier_id` (cascade), `type`, `actor_id` (null for
the driver's own action or for a system path), `reason`, `changes` (jsonb `[{field, from, to}]`), `created_at`.

Types: `created`, `submitted`, `resubmitted`, `withdrawn`, `approved`, `rejected`, `suspended`,
`reinstated`, `deregistered`, `document_uploaded`, `document_replaced`, `details_changed`,
`bank_viewed` (bank_details_spec.md §3).

`details_changed` is written only when one of **company name, SIRET, phone, address line, postal
code, city** actually moved (`diffTracked`), once the file is no longer a draft. Blank, null and
whitespace are the same nothing.

## 3. Rules

1. **Recording never fails the action.** `carrierFileHistory.record` swallows and logs its own
   errors: it describes a transition that already happened.
2. **Insert only.** `carrier-file-events.dal.ts` has no update and no delete. Reads live in
   `admin-user-activity.dal.ts`, so the activity service stays read-only (its test fails on a write).
3. **Not recorded:** the document-expiry cron's automatic suspension (no actor, written by a
   different path); a follow-up if the client asks.

## 4. Reading

`GET /api/admin/users/:id/file-history` (staff, as the other activity routes) →
`{ items, total }`, newest first, at most 200. The tab shows the event, the actor's name, the
reason and each change as « champ : avant → après ».

## 5. Test coverage required (met)

`carrier-file-history.service.test.ts` (diff rules, `record` swallowing a failed write,
`recordChanges` silent when nothing moved); `admin-user-activity.service.test.ts` (file counts).
