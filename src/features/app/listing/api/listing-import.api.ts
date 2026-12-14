import { api } from "@/lib/fetcher";

/** R15 (docs/specs/listing_import_spec.md): read a file, then create drafts from it. */
export interface ImportRowReport {
  line: number;
  title: string;
  from: string;
  to: string;
  problem: string | null;
}

export interface ImportAnalysis {
  rows: ImportRowReport[];
  valid: number;
  invalid: number;
  ignoredColumns: string[];
  csv: string;
  usedModel: boolean;
}

export interface ImportResult {
  created: number;
  skipped: { line: number; problem: string }[];
  draftIds: string[];
}

export const listingImportApi = {
  analyse: (csv: string) => api.post<ImportAnalysis>("/api/listings/import", { csv }),
  confirm: (csv: string) => api.post<ImportResult>("/api/listings/import/confirm", { csv }),
};
