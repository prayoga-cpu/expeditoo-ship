# Specification: Coordonnées bancaires complètes du chauffeur

**Amends:** CLAUDE.md gotcha 5 (« never persist a typed IBAN in full — only the last 4 »),
`docs/specs/payout_safety_spec.md` (the IBAN last 4 on the withdrawal queue).
**Date:** 2026-12-14 · **Release:** 2.127.0 · **Client rows:** V5 (asked four times by Nicolas, once by
Evan), decided by the owner on 13 Dec: « full IBAN with holder name, encrypted, its own table,
readable in full by admin and finance only ».

---

## 1. Why

Payouts are recorded by hand: an operator makes a bank transfer outside the app. With only the
last four characters of a typed IBAN on file, the person paying had to open the RIB PDF in the
driver's compliance documents. The client wants the account in the file, with the holder's name.

## 2. What is stored

`carrier_bank_accounts` (migration `0060`): `carrier_id` (primary key, one account per driver,
cascade), `holder_name` (plain: shown beside the last 4), `iban_enc`, `bic_enc` (AES-256-GCM,
`nonce.tag.ciphertext`, base64), `updated_at`. Saving replaces the row.

`src/lib/field-crypto.ts` holds the cipher. The key is **`BANK_DATA_KEY`**: 32 random bytes in base64
(`openssl rand -base64 32`), in the host's environment only. A database copy, a backup or the
anonymised dev mirror carries ciphertext and no way to read it. A key of any other length counts
as no key.

**No key, no full IBAN.** `carrierBankService.save` returns `false` and logs a warning; the carrier
keeps what they had before (last 4 only). The form is never blocked by missing configuration.

The existing columns `iban_last4` and `bic_last4` stay and are still written: the queue and the
profile show them without decrypting anything.

## 3. Who reads it

`carrierBankService.reveal(actor, carrierId)`:

- **admin or finance only.** Not operator, not support (`FORBIDDEN`, 403, a typed
  `CarrierBankError`), whatever the UI shows.
- Every successful read writes a `bank_viewed` event on the driver's file
  (`carrier_file_events`, actor and time), so the history tab says who looked and when.
- `GET /api/admin/carriers/:id/bank-account` answers `Cache-Control: no-store`.
- `ibanEnc` and `bicEnc` are in `NEVER_SENT` (`api-response.ts`): `ok()` drops them even if a
  service forgets.

The withdrawal queue shows the holder's name beside the last 4 and, for admin and finance, an
« Afficher l'IBAN » button. The decrypted account lives in that component's state and is forgotten
on « Masquer ». An operator sees neither the button nor the account.

## 4. The form

« Coordonnées bancaires pour recevoir l'argent des missions réalisées » gains a required
**holder name** (2–80 characters). IBAN and BIC are validated as before.

## 5. Operator to-do

Set `BANK_DATA_KEY` in Vercel Production and in Preview (`dev`) with **different** values, and in
`.env.local`; keep a copy outside Vercel — **lose the key and every stored IBAN is unreadable**.
Rotating means re-encrypting every row (a script, not built).

## 6. Test coverage required (met)

`field-crypto.test.ts` (round trip, fresh nonce, wrong key, altered ciphertext, malformed,
32-byte rule), `carrier-bank.service.test.ts` (encrypted at rest, no-key fallback, finance and
admin read, operator and support refused with a typed error, unknown driver and no account,
`bank_viewed` written only on success), `WithdrawalQueue.test.tsx` fixture.

## 7. Not decided

Whether a lawyer wants the IBAN readable at all (STATUS Operator to-do: lawyer). This spec
follows the owner's decision of 13 Dec; removing the feature is dropping the table and the button.
