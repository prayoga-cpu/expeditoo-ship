import { api } from "@/lib/fetcher";

/** V3 (docs/specs/change_email_spec.md): a code to the new address, then the move. */
export const changeEmailApi = {
  request: (newEmail: string) =>
    api.post<{ sentTo: string }>("/api/users/me/email/request", { newEmail }),
  confirm: (newEmail: string, code: string) =>
    api.post<{ email: string }>("/api/users/me/email/confirm", { newEmail, code }),
};
