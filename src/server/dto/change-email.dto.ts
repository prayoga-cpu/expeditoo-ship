import { z } from "zod";

import { EMAIL_CODE_LENGTH, codeDigits } from "@/lib/email-code";

// V3 (docs/specs/change_email_spec.md): the address a signed-in person wants to
// move to, then the six digits the new inbox received.

const newEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("INVALID_EMAIL")
  .max(254);

export const requestEmailChangeSchema = z.object({ newEmail });

export const confirmEmailChangeSchema = z.object({
  newEmail,
  // « 123 456 », « 123-456 » and « 123456 » are one code, as at sign-up.
  code: z
    .string()
    .transform(codeDigits)
    .refine((digits) => digits.length === EMAIL_CODE_LENGTH, "INVALID_CODE"),
});

export type RequestEmailChangeInput = z.infer<typeof requestEmailChangeSchema>;
export type ConfirmEmailChangeInput = z.infer<typeof confirmEmailChangeSchema>;
