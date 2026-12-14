import { z } from "zod";

import { assistantModels, getAssistantClient } from "@/lib/ai/openai";
import {
  applyMapping,
  deterministicMapping,
  IMPORT_COLUMNS,
  IMPORT_KEYS,
  isOwnFormat,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  mergeModelMapping,
  ownMapping,
  parseCsv,
  rewrittenCsv,
  rowToInput,
  unmappedHeaders,
  type ColumnMapping,
  type ImportKey,
  type ImportValues,
} from "@/lib/listing-import";
import { createListingSchema } from "@/server/dto/listings.dto";
import { listingsService } from "@/server/services/listings.service";

/**
 * Importing a file of requests (R15, docs/specs/listing_import_spec.md).
 *
 * Two calls, and only the second writes. `analyse` reads whatever the client's
 * system exported, says which of their columns is which of ours, and hands back
 * the same rows in OUR format with a « remarque » on each row that cannot
 * become a request. `confirm` takes that file back and turns each valid row
 * into a **draft** — never a published request: a draft is the requester's to
 * read and publish (gotcha 19), so a wrong column costs a correction, not a
 * request nobody meant to post.
 *
 * The model only names columns. It sees the headers and three sample rows, it
 * never rewrites a value, and with no key the deterministic synonyms still run.
 */

export class ListingImportError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string
  ) {
    super(message ?? code);
    this.name = "ListingImportError";
  }
}

const MODEL_TIMEOUT_MS = 15_000;
const SAMPLE_ROWS = 3;

export interface ImportRowReport {
  /** 1-based line in the client's file, header included. */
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
  /** Their columns the mapping left out — shown so nothing is dropped silently. */
  ignoredColumns: string[];
  /** Our file, to download, check and send back to `confirm`. */
  csv: string;
  usedModel: boolean;
}

export interface ImportResult {
  created: number;
  skipped: { line: number; problem: string }[];
  draftIds: string[];
}

const REASONS: Record<string, string> = {
  INVALID_POSTAL_CODE: "code postal invalide",
  UNSUPPORTED_COUNTRY: "pays non pris en charge",
  LOCATION_OUT_OF_COUNTRY: "adresse hors du pays",
  FLOOR_REQUIRED: "étage requis",
  APARTMENT_FLOOR_REQUIRED: "étage requis",
};

const FIELD_LABELS: Record<string, string> = {
  title: "titre",
  weightKg: "poids",
  budgetCents: "budget",
  pickupFrom: "date de retrait",
  dropoffFrom: "date de livraison",
  "pickup.city": "ville de départ",
  "pickup.postalCode": "code postal de départ",
  "dropoff.city": "ville d'arrivée",
  "dropoff.postalCode": "code postal d'arrivée",
};

/** The schema's own refusal, in the words of the file's columns. */
export function reasonFromIssues(issues: z.ZodIssue[]): string {
  const first = issues[0];
  if (!first) return "ligne illisible";
  const path = first.path.join(".");
  const known = REASONS[first.message];
  const label = FIELD_LABELS[path];
  if (known) return label ? `${label} : ${known}` : known;
  return label ? `${label} invalide` : "ligne invalide";
}

/** One row → a draft input, or why not. The schema has the last word. */
export function validateRow(values: ImportValues): { input?: z.output<typeof createListingSchema>; problem?: string } {
  const built = rowToInput(values);
  if (!built.ok) return { problem: built.reason };
  const parsed = createListingSchema.safeParse(built.input);
  return parsed.success ? { input: parsed.data } : { problem: reasonFromIssues(parsed.error.issues) };
}

function readFile(text: string) {
  if (Buffer.byteLength(text, "utf8") > MAX_IMPORT_BYTES) throw new ListingImportError("FILE_TOO_LARGE", 413);
  const table = parseCsv(text);
  if (table.length < 2) throw new ListingImportError("FILE_EMPTY", 422);
  const [headers, ...rows] = table;
  if (rows.length > MAX_IMPORT_ROWS) throw new ListingImportError("TOO_MANY_ROWS", 422);
  return { headers: headers.map((h) => h.trim()), rows };
}

const MODEL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [...IMPORT_KEYS],
  properties: Object.fromEntries(
    IMPORT_KEYS.map((key) => [key, { type: ["string", "null"] }])
  ),
};

/** The columns the model recognises that the synonyms did not. Headers and samples only. */
async function modelMapping(headers: string[], rows: string[][]): Promise<Partial<Record<ImportKey, string | null>> | null> {
  const client = getAssistantClient();
  if (!client) return null;
  const columns = IMPORT_COLUMNS.map((c) => `${c.key}: ${c.header}`).join("\n");
  const sample = rows.slice(0, SAMPLE_ROWS).map((r) => r.join(" | ")).join("\n");
  try {
    const response = await client.chat.completions.create(
      {
        model: assistantModels().model,
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You match the columns of a transport-request spreadsheet to a fixed list of fields. " +
              "For each field answer the EXACT header text of the matching column, or null when none matches. " +
              "Never invent a header. Use each header at most once. Headers are French or English.",
          },
          {
            role: "user",
            content: `Fields:\n${columns}\n\nHeaders: ${headers.join(" | ")}\n\nFirst rows:\n${sample}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "column_mapping", strict: true, schema: MODEL_SCHEMA as never },
        },
      },
      { timeout: MODEL_TIMEOUT_MS, maxRetries: 0 }
    );
    const raw = response.choices[0]?.message?.content;
    return raw ? (JSON.parse(raw) as Partial<Record<ImportKey, string | null>>) : null;
  } catch {
    // A model that is down costs the guess, not the import: the synonyms ran.
    return null;
  }
}

const requiredMissing = (mapping: ColumnMapping) =>
  IMPORT_COLUMNS.some((c) => c.required && mapping[c.key] === undefined);

export const listingImportService = {
  async analyse(text: string): Promise<ImportAnalysis> {
    const { headers, rows } = readFile(text);
    let mapping: ColumnMapping = isOwnFormat(headers) ? ownMapping(headers) : deterministicMapping(headers);
    let usedModel = false;

    if (requiredMissing(mapping)) {
      const proposed = await modelMapping(headers, rows);
      if (proposed) {
        mapping = mergeModelMapping(mapping, headers, proposed);
        usedModel = true;
      }
    }

    const values = applyMapping(rows, mapping);
    const reports: ImportRowReport[] = [];
    const remarks: (string | null)[] = [];
    values.forEach((row, i) => {
      const { problem } = validateRow(row);
      remarks.push(problem ?? null);
      reports.push({
        line: i + 2,
        title: row.title ?? "",
        from: [row.pickupCity, row.pickupPostalCode].filter(Boolean).join(" "),
        to: [row.dropoffCity, row.dropoffPostalCode].filter(Boolean).join(" "),
        problem: problem ?? null,
      });
    });

    const invalid = remarks.filter(Boolean).length;
    return {
      rows: reports,
      valid: values.length - invalid,
      invalid,
      ignoredColumns: unmappedHeaders(headers, mapping),
      csv: rewrittenCsv(values, remarks),
      usedModel,
    };
  },

  /** Our own file only: a foreign file must go through `analyse` first. */
  async confirm(userId: string, text: string): Promise<ImportResult> {
    const { headers, rows } = readFile(text);
    if (!isOwnFormat(headers)) throw new ListingImportError("NOT_OWN_FORMAT", 422);

    const values = applyMapping(rows, ownMapping(headers));
    const result: ImportResult = { created: 0, skipped: [], draftIds: [] };

    for (const [i, row] of values.entries()) {
      const line = i + 2;
      const { input, problem } = validateRow(row);
      if (!input) {
        result.skipped.push({ line, problem: problem ?? "ligne invalide" });
        continue;
      }
      try {
        const draft = await listingsService.createListing(userId, { ...input, publish: false });
        result.created += 1;
        result.draftIds.push(String((draft as { id?: string }).id ?? ""));
      } catch (error) {
        result.skipped.push({ line, problem: error instanceof Error ? error.message : "échec" });
      }
    }
    return result;
  },
};
