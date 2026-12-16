-- V25 of the 13 December messages, decided on 2026-12-16: a requester may post
-- at a fixed price, with no negotiation. An offer on such a request is at the
-- budget or it is refused, and no counter-price is taken.
--
-- Additive: every existing request stays negotiable.

ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "is_fixed_price" boolean DEFAULT false NOT NULL;
