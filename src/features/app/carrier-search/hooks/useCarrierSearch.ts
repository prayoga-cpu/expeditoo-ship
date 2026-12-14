"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ApiError } from "@/lib/fetcher";
import { carrierSearchApi, type CarrierSearchQuery } from "../api/carrier-search.api";

const CODES: Record<string, string> = {
  FROM_NOT_FOUND: "errors.fromNotFound",
  TO_NOT_FOUND: "errors.toNotFound",
  DATE_IN_PAST: "errors.dateInPast",
  MATCH_NOT_FOUND: "errors.matchNotFound",
  CONTACT_RATE_LIMITED: "errors.rateLimited",
  SEARCH_RATE_LIMITED: "errors.rateLimited",
};

/** The server's `code` picks the sentence; an unknown one is the generic line. */
export function searchErrorKey(error: unknown, fallback: string): string {
  const code = error instanceof ApiError ? error.code : "";
  return CODES[code] ?? fallback;
}

/**
 * The query is held by the screen and only set on « Rechercher », so typing a
 * town does not fire a request per keystroke. The whole react-query result is
 * returned: the screen branches on `isError` (CLAUDE.md gotcha 9).
 */
export function useCarrierSearch(query: CarrierSearchQuery | null) {
  return useQuery({
    queryKey: ["carrier-search", query],
    queryFn: () => carrierSearchApi.search(query as CarrierSearchQuery),
    enabled: query !== null,
    retry: false,
  });
}

export function useContactFromSearch(query: CarrierSearchQuery | null) {
  const t = useTranslations("carrierSearch");
  const router = useRouter();

  return useMutation({
    mutationFn: (matchId: string) =>
      carrierSearchApi.contact(query as CarrierSearchQuery, matchId),
    onSuccess: ({ conversationId }) => router.push(`/messages/${conversationId}`),
    onError: (error) => toast.error(t(searchErrorKey(error, "errors.contactFailed"))),
  });
}
