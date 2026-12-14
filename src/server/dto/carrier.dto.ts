import { z } from "zod";
import {
  CARRIER_LANGUAGES,
  MAX_AREAS_CHARS,
  MAX_EXPERIENCE_YEARS,
  MAX_INSURANCE_EUR,
} from "@/lib/carrier-profile-extras";
import {
  isValidCompanyNumber,
  normalizeCompanyNumber,
  isValidIban,
  isValidBic,
  isValidPlate,
  isValidContactPhone,
  isValidVat,
  normalizeVat,
  CONTACT_POSTAL_CODE_PATTERN,
} from "@/lib/french-identifiers";
import {
  VEHICLE_TYPES,
  DOCUMENT_KINDS,
  ACCEPTED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
} from "@/lib/carrier-constants";

// ========================================
// Carrier DTO
// ========================================
// See docs/specs/carrier_kyc_spec.md §3.

/**
 * The vocabulary itself lives in `@/lib/carrier-constants` so the carrier
 * screens can share it without pulling a server module into the client bundle.
 */
export {
  VEHICLE_TYPES,
  DOCUMENT_KINDS,
  REQUIRED_DOCUMENT_KINDS,
  EXPIRING_DOCUMENT_KINDS,
  ACCEPTED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
} from "@/lib/carrier-constants";

/**
 * How to reach the person, for both kinds. A driver may live or be registered
 * outside France, so the phone and the postal code take a French form or an
 * international one (driver_types_spec.md §8). Every format rule here and in
 * the forms comes from `@/lib/french-identifiers`.
 */
const contactFields = {
  contactPhone: z.string().refine(isValidContactPhone, "INVALID_PHONE"),
  addressLine: z.string().trim().min(1).max(300),
  city: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().regex(CONTACT_POSTAL_CODE_PATTERN, "INVALID_POSTAL_CODE"),
  bio: z.string().max(2000).optional(),
  // I1 — optional extras. Absent leaves the stored value alone; the form sends
  // an empty list or null to clear one.
  languages: z.array(z.enum(CARRIER_LANGUAGES)).max(CARRIER_LANGUAGES.length).optional(),
  areasServed: z.string().trim().max(MAX_AREAS_CHARS).nullable().optional(),
  experienceYears: z.number().int().min(0).max(MAX_EXPERIENCE_YEARS).nullable().optional(),
  insured: z.boolean().nullable().optional(),
  insuranceAmountEur: z.number().int().min(0).max(MAX_INSURANCE_EUR).nullable().optional(),
};

/** The outside carrier: the full file, `carrier` role on approval. */
const professionalApplicationSchema = z.object({
  kind: z.literal("professional"),
  companyName: z.string().min(2).max(200),
  // A SIRET, or a foreign company number — the column and the code keep the
  // French name. Stored normalised, which is what the uniqueness check compares.
  siret: z
    .string()
    .transform(normalizeCompanyNumber)
    .refine(isValidCompanyNumber, "INVALID_SIRET"),
  vatNumber: z.string().transform(normalizeVat).refine(isValidVat, "INVALID_VAT").optional(),
  legalForm: z.string().max(100).optional(),
  ...contactFields,
});

/**
 * The in-house Expeditop driver: a person, not a business, so no company, SIRET
 * or legal form — just how to reach them. `driver` role on approval
 * (driver_types_spec.md §3).
 */
const inHouseApplicationSchema = z.object({
  kind: z.literal("private"),
  ...contactFields,
});

/**
 * `kind` is how the form says which of the two it is. A body without one is a
 * professional application, which is what every client sent before the two
 * kinds existed.
 */
export const upsertCarrierSchema = z.preprocess(
  (value) =>
    value && typeof value === "object" && !("kind" in value)
      ? { ...value, kind: "professional" }
      : value,
  z.discriminatedUnion("kind", [professionalApplicationSchema, inHouseApplicationSchema])
);

export type UpsertCarrierInput = z.infer<typeof upsertCarrierSchema>;

/**
 * Banking details, validated here. The last 4 of each stay on the carrier row
 * (carrier_kyc_spec.md §4.3); since V5 (13 Dec) the account is also kept in
 * full, encrypted, in its own table with the holder's name
 * (`bank_details_spec.md`).
 */
export const carrierBankingSchema = z.object({
  accountHolder: z.string().trim().min(2, "INVALID_HOLDER").max(80, "INVALID_HOLDER"),
  iban: z.string().refine(isValidIban, "INVALID_IBAN"),
  bic: z.string().refine(isValidBic, "INVALID_BIC"),
});

export type CarrierBankingInput = z.infer<typeof carrierBankingSchema>;

export const createVehicleSchema = z.object({
  type: z.enum(VEHICLE_TYPES),
  make: z.string().max(80).optional(),
  model: z.string().max(80).optional(),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 1).optional(),
  plateNumber: z.string().trim().refine(isValidPlate, "INVALID_PLATE"),
  maxWeightKg: z.number().positive().max(44_000),
  maxLengthCm: z.number().positive().optional(),
  maxWidthCm: z.number().positive().optional(),
  maxHeightCm: z.number().positive().optional(),
  features: z.array(z.string()).default([]),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

/**
 * driver_types_spec.md §4. The vehicle is required: an in-house driver only ever
 * gets work through direct assignment, and `assignDirect` refuses a carrier with
 * no vehicle on file. `mode` says whether the email already has an account
 * (`existing`, converted) or not (`invite`, created and mailed an invitation).
 */
export const createDriverSchema = z
  .object({
    mode: z.enum(["existing", "invite"]),
    name: z.string().trim().min(2).max(200).optional(),
    email: z.string().email(),
    vehicle: createVehicleSchema.pick({
      type: true,
      maxWeightKg: true,
      plateNumber: true,
    }),
    ...contactFields,
  })
  .refine((data) => data.mode === "existing" || Boolean(data.name), {
    path: ["name"],
    message: "NAME_REQUIRED",
  });

export type CreateDriverInput = z.infer<typeof createDriverSchema>;

export const updateVehicleSchema = createVehicleSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;

export const uploadDocumentSchema = z.object({
  kind: z.enum(DOCUMENT_KINDS),
  objectKey: z.string().min(1),
  mimeType: z.enum(ACCEPTED_DOCUMENT_MIME_TYPES, {
    errorMap: () => ({ message: "UNSUPPORTED_DOCUMENT_TYPE" }),
  }),
  sizeBytes: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
  expiresAt: z.coerce.date().optional(),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;

export const rejectCarrierSchema = z.object({
  reason: z.string().min(3).max(1000),
});

export const suspendCarrierSchema = z.object({
  reason: z.string().min(3).max(1000),
});

/**
 * « Absent » on or off (client_feedback_2026_10_29_spec.md §REQ-02). `until`
 * is the return instant — the browser's own midnight on the day picked — or
 * null for "until I say so".
 */
export const carrierAvailabilitySchema = z.discriminatedUnion("absent", [
  z.object({
    absent: z.literal(true),
    until: z.string().datetime({ offset: true }).nullable().default(null),
    reason: z.string().trim().max(500).nullable().default(null),
  }),
  z.object({ absent: z.literal(false) }),
]);

/** « Contact confirmé » — an operator records they have reached the applicant. */
export const carrierContactConfirmedSchema = z.object({ confirmed: z.boolean() });

export type CarrierAvailabilityInput = z.infer<typeof carrierAvailabilitySchema>;

/** « Me désinscrire » — a reason is optional for the driver, required of an admin. */
export const deregisterSelfSchema = z.object({
  reason: z.string().trim().max(1000).nullable().default(null),
});

export const deregisterCarrierSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});
