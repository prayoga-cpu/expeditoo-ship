"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requiredContactApi } from "../api/contact.api";
import { contactKeys } from "./useContactDetails";

export const requiredContactKey = ["required-contact"] as const;

/**
 * Asked once per visit by the app shell. A failed read is treated as
 * « nothing to ask »: the dialog blocks the whole app, so it must never
 * appear on a guess (required_contact_spec.md §4).
 */
export function useRequiredContact(enabled: boolean) {
  return useQuery({
    queryKey: requiredContactKey,
    queryFn: requiredContactApi.status,
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}

export function useCompleteRequiredContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requiredContactApi.complete,
    onSuccess: (status) => {
      queryClient.setQueryData(requiredContactKey, status);
      void queryClient.invalidateQueries({ queryKey: contactKeys.mine });
      void queryClient.invalidateQueries({ queryKey: ["user-addresses"] });
    },
  });
}
