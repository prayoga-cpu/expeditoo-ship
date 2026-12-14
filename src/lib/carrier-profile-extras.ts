/**
 * The optional extras of a driver application (I1, 13 December): « créer les
 * rubriques complémentaires ». None is required to send the file, and none is
 * shown to a requester; the reviewer reads them.
 *
 * One list for the migration's meaning, the DTO and the form — never restated
 * (gotcha 8). Labels live in the catalogues under `carrier.application.extras`.
 */
export const CARRIER_LANGUAGES = [
  "fr",
  "en",
  "es",
  "de",
  "it",
  "pt",
  "nl",
  "ar",
  "ro",
  "pl",
  "tr",
  "zh",
] as const;

export type CarrierLanguage = (typeof CARRIER_LANGUAGES)[number];

/** A career, not a lie: past 60 years is a typing slip. */
export const MAX_EXPERIENCE_YEARS = 60;

/** Insurance amounts in whole euros, up to 50 M€ (a cargo policy never needs more). */
export const MAX_INSURANCE_EUR = 50_000_000;

export const MAX_AREAS_CHARS = 200;
