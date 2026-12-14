-- I1 of the 13 December messages (docs/specs/client_feedback_2026_12_13_spec.md):
-- the optional « rubriques complémentaires » of a driver application — languages,
-- areas served, years of experience, insurance. Additive and optional: a file
-- that says nothing here is exactly as valid as before, and nothing to backfill.

ALTER TABLE "carriers" ADD COLUMN IF NOT EXISTS "languages" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "carriers" ADD COLUMN IF NOT EXISTS "areas_served" text;--> statement-breakpoint
ALTER TABLE "carriers" ADD COLUMN IF NOT EXISTS "experience_years" smallint;--> statement-breakpoint
ALTER TABLE "carriers" DROP CONSTRAINT IF EXISTS "carriers_experience_years_check";--> statement-breakpoint
ALTER TABLE "carriers" ADD CONSTRAINT "carriers_experience_years_check" CHECK ("experience_years" IS NULL OR "experience_years" BETWEEN 0 AND 60);--> statement-breakpoint
ALTER TABLE "carriers" ADD COLUMN IF NOT EXISTS "insured" boolean;--> statement-breakpoint
ALTER TABLE "carriers" ADD COLUMN IF NOT EXISTS "insurance_amount_eur" integer;--> statement-breakpoint
ALTER TABLE "carriers" DROP CONSTRAINT IF EXISTS "carriers_insurance_amount_check";--> statement-breakpoint
ALTER TABLE "carriers" ADD CONSTRAINT "carriers_insurance_amount_check" CHECK ("insurance_amount_eur" IS NULL OR ("insurance_amount_eur" >= 0 AND "insurance_amount_eur" <= 50000000));
