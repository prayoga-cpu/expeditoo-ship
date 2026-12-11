# Plan — feedback of the evening of 10 December (2.123.0)

Specs: `docs/specs/client_feedback_2026_12_10_evening_spec.md`, `docs/specs/automatic_payouts_spec.md`.

| Step | Files | Depends on |
|---|---|---|
| 1. Record K1–K5 in the portal | `STATUS.md` | — |
| 2. K5 remove the over-budget note | `SubmitOfferForm.tsx`, `ThreadOfferDialog.tsx`, catalogues | — |
| 3. K4 stack the two ends | `JobDetail.tsx`, its test, catalogues | — |
| 4. K3 bar and back link on the job page | `MainLayout.tsx`, `JobDetail.tsx`, `JobBidSection.tsx` | — |
| 5. K2 action row pinned below `lg` | `JobForm.tsx` | — |
| 6. K1 release route, registry, schedule | `api/cron/release-payouts`, `cron-health.service.ts`, `scheduled-jobs.yml` | — |
| 7. K1 opening an account: guard, return target | `stripe.service.ts`, `api/stripe/connect/*` | — |
| 8. K1 earnings screen | `withdrawals.dal.ts`, `withdrawals.service.ts`, `AutoPayoutCard.tsx`, `WithdrawalPanel.tsx`, catalogues | 7 |
| 9. Gates, browser pass at 390 and 820 px | — | 2–8 |
| 10. Release record | `CHANGELOG.md`, `CHANGELOG.fr.md`, `STATUS.md`, `package.json`, `version.ts`, `CLAUDE.md` | 9 |

No migration. The launch to `main` is the owner's step: it is what starts real transfers (`automatic_payouts_spec.md` §6).
