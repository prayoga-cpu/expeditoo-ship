"use client";

import { useMutation } from "@tanstack/react-query";

import { useSession } from "@/lib/auth-client";
import { ApiError } from "@/lib/fetcher";
import { changeEmailApi } from "../api/change-email.api";

/** The server's `code` picks the sentence; anything else is the generic line. */
const KNOWN = [
  "SAME_EMAIL",
  "GOOGLE_ONLY",
  "EMAIL_TAKEN",
  "BORROWED_SESSION",
  "SEND_FAILED",
  "CODE_EXPIRED",
  "INVALID_CODE",
  "TOO_MANY_ATTEMPTS",
  "INVALID_EMAIL",
  "CHANGE_EMAIL_RATE_LIMITED",
] as const;

export function changeEmailErrorKey(error: unknown): string {
  const code = error instanceof ApiError ? error.code : "";
  return (KNOWN as readonly string[]).includes(code) ? `errors.${code}` : "errors.generic";
}

export function useRequestEmailChange() {
  return useMutation({ mutationFn: changeEmailApi.request });
}

/** Re-reads the session past its cookie cache: the header must show the new address. */
export function useConfirmEmailChange() {
  const { refetch } = useSession();
  return useMutation({
    mutationFn: ({ newEmail, code }: { newEmail: string; code: string }) =>
      changeEmailApi.confirm(newEmail, code),
    onSuccess: async () => {
      await refetch({ query: { disableCookieCache: true } });
    },
  });
}
