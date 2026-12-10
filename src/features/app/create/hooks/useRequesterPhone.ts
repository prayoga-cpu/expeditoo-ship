"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isValidPhoneNumber } from "libphonenumber-js/min";
import { api } from "@/lib/fetcher";
import { contactApi, type ContactDetails } from "@/features/app/profile/api/contact.api";
import { contactKeys } from "@/features/app/profile/hooks/useContactDetails";

/**
 * The requester's own phone, asked on the last step the first time they
 * publish (phones_spec.md §1). An account that already has one sees nothing.
 *
 * `ensure` is what « Publier » awaits: it saves the typed number, and says
 * `false` when there is none to save — the server would answer
 * `PHONE_REQUIRED` to the same request.
 */
export function useRequesterPhone(enabled = true) {
  const queryClient = useQueryClient();
  const { data, isSuccess } = useQuery({
    queryKey: contactKeys.mine,
    queryFn: contactApi.mine,
    // A guest has no account to read a phone from (guest_request_spec.md).
    enabled,
  });
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<"required" | "invalid" | "saveFailed" | null>(null);

  const needed = isSuccess && !data?.phone;

  const ensure = useCallback(async (): Promise<boolean> => {
    if (!needed) return true;
    if (!phone.trim()) {
      setError("required");
      return false;
    }
    if (!isValidPhoneNumber(phone, "FR")) {
      setError("invalid");
      return false;
    }
    try {
      const saved = await api.put<ContactDetails>("/api/users/me/contact", { phone });
      queryClient.setQueryData(contactKeys.mine, saved);
      setError(null);
      return true;
    } catch {
      setError("saveFailed");
      return false;
    }
  }, [needed, phone, queryClient]);

  const change = useCallback((value: string) => {
    setPhone(value);
    setError(null);
  }, []);

  /** The server refused for want of a phone: show the field again. */
  const refresh = useCallback(() => {
    setError("required");
    void queryClient.invalidateQueries({ queryKey: contactKeys.mine });
  }, [queryClient]);

  return { needed, phone, error, change, ensure, refresh };
}

export type RequesterPhoneApi = ReturnType<typeof useRequesterPhone>;
