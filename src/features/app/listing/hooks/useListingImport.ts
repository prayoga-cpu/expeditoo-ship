"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/fetcher";
import { listingImportApi } from "../api/listing-import.api";

const KNOWN = ["FILE_TOO_LARGE", "FILE_EMPTY", "TOO_MANY_ROWS", "NOT_OWN_FORMAT", "RATE_LIMITED"] as const;

/** The server's `code` picks the sentence; anything else is the generic line. */
export function importErrorKey(error: unknown): string {
  const code = error instanceof ApiError ? error.code : "";
  return (KNOWN as readonly string[]).includes(code) ? `errors.${code}` : "errors.generic";
}

export function useAnalyseImport() {
  return useMutation({ mutationFn: (csv: string) => listingImportApi.analyse(csv) });
}

export function useConfirmImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (csv: string) => listingImportApi.confirm(csv),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-jobs"] }),
  });
}

/** The corrected file, as a download: nothing leaves the browser. */
export function downloadCsv(csv: string, name = "demandes-expeditop.csv") {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
