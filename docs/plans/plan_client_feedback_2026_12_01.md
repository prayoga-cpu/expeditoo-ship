# Plan — client feedback of 1 December 2026 (2.101.0)

Source: Nicolas's and Evan's WhatsApp messages and two in-app feedback tickets (`#-W82_9L8`, `#DLGSIYBD`), classified in the
monitor at the top of `STATUS.md`. Spec: `docs/specs/client_feedback_2026_12_01_spec.md`.

## This release (the « ready » rows)
1. Negotiation: `CounterResponse` in `MyOffers` / `MyOfferCard`; live price on the chat card (`messages.dal.ts`, `ThreadOfferBubble`);
   `withdrawOffer` closes the card (`threadOffersDal.withdrawByOfferId`); refetch on focus; counter button in the pending row.
2. Same-day: `bookedSlot` on `endsAt`, book from now; `OfferCard.isAhead`.
3. Layout / photos: `MyOffers` row; `JobPhotos` in `JobDetail`.
4. Forms: contact phone optional (`schemas.ts`, `jobs.api.ts`, `JobForm.tsx`); driver address marked required and trimmed.
5. Admin: `/api/admin/payments` joins `listings`; `PaymentsTable` column.
6. Copy / header: `marketing.search.*`, `marketing.hero.badge`, `LandingNavbar`.
7. Release: `CHANGELOG.md` + `.fr.md`, `STATUS.md`, `package.json`, `version.ts`.

## Left, in order
Retest B2/B3/B4/B6 on devices → questions to Nicolas (C4, C9, B8, Q5, Q6) → spec C16 with C7/C8 → C13 + C14 → C18.
