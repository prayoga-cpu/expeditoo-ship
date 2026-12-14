import { toCsv } from "@/lib/csv";

/**
 * Importing a file of requests (R15, docs/specs/listing_import_spec.md).
 *
 * A client's system exports its own columns; ours are fixed. The model's only
 * job is to say which of *their* columns is which of *ours* — the values are
 * never rewritten by it, so a figure cannot be invented on the way. The result
 * is a file in our format that the client checks and sends again, and only that
 * second file creates anything (as drafts, gotcha 19).
 *
 * Pure: no network, no clock but the one passed in. The service owns the model
 * call and the database.
 */

export interface ImportColumn {
  key: ImportKey;
  /** The header of our format, French like the product. */
  header: string;
  /** Lower-case, accent-free fragments a client's header may contain. */
  synonyms: string[];
  required: boolean;
}

export const IMPORT_KEYS = [
  "title",
  "weightKg",
  "quantity",
  "pickupAddress",
  "pickupPostalCode",
  "pickupCity",
  "dropoffAddress",
  "dropoffPostalCode",
  "dropoffCity",
  "pickupDate",
  "dropoffDate",
  "budgetEur",
  "description",
] as const;

export type ImportKey = (typeof IMPORT_KEYS)[number];

export const IMPORT_COLUMNS: ImportColumn[] = [
  { key: "title", header: "titre", required: true, synonyms: ["titre", "title", "objet", "designation", "libelle", "produit", "article", "item", "name", "nom"] },
  { key: "weightKg", header: "poids_kg", required: true, synonyms: ["poids", "weight", "kg"] },
  { key: "quantity", header: "quantite", required: false, synonyms: ["quantite", "quantity", "qte", "qty", "nombre", "colis"] },
  { key: "pickupAddress", header: "adresse_depart", required: false, synonyms: ["adresse depart", "adresse enlevement", "adresse retrait", "pickup address", "origin address", "from address", "adresse d enlevement"] },
  { key: "pickupPostalCode", header: "code_postal_depart", required: false, synonyms: ["cp depart", "code postal depart", "cp enlevement", "pickup postal", "origin zip", "from zip", "cp retrait"] },
  { key: "pickupCity", header: "ville_depart", required: true, synonyms: ["ville depart", "ville enlevement", "ville retrait", "pickup city", "origin city", "from city", "depart", "origine", "from"] },
  { key: "dropoffAddress", header: "adresse_arrivee", required: false, synonyms: ["adresse arrivee", "adresse livraison", "dropoff address", "delivery address", "destination address", "to address"] },
  { key: "dropoffPostalCode", header: "code_postal_arrivee", required: false, synonyms: ["cp arrivee", "code postal arrivee", "cp livraison", "dropoff postal", "delivery zip", "destination zip", "to zip"] },
  { key: "dropoffCity", header: "ville_arrivee", required: true, synonyms: ["ville arrivee", "ville livraison", "dropoff city", "delivery city", "destination city", "to city", "arrivee", "destination", "to"] },
  { key: "pickupDate", header: "date_retrait", required: true, synonyms: ["date retrait", "date enlevement", "date depart", "pickup date", "collection date", "date de chargement"] },
  { key: "dropoffDate", header: "date_livraison", required: false, synonyms: ["date livraison", "date arrivee", "delivery date", "dropoff date", "date de livraison"] },
  { key: "budgetEur", header: "budget_eur", required: true, synonyms: ["budget", "prix", "price", "montant", "tarif", "amount", "eur"] },
  { key: "description", header: "description", required: false, synonyms: ["description", "details", "detail", "commentaire", "comment"] },
];

/** The column that carries a problem back to the client; never read on the way in. */
export const REMARK_HEADER = "remarque";

export const MAX_IMPORT_BYTES = 1_000_000;
export const MAX_IMPORT_ROWS = 200;

/** « Date de Retrait » and « date_retrait » are one header. */
export const normaliseHeader = (header: string) =>
  header
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** The delimiter a spreadsheet used: whichever of `;` `,` tab the first line holds most. */
export function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [";", ",", "\t"].map((d) => [d, firstLine.split(d).length - 1] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ";";
}

/** RFC 4180 enough for a spreadsheet's export: quotes, doubled quotes, newlines in cells, BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** `key` → the index of the client's column that holds it. */
export type ColumnMapping = Partial<Record<ImportKey, number>>;

/** Is this already our format? Every header ours, in any order: nothing to map. */
export function isOwnFormat(headers: string[]): boolean {
  const have = new Set(headers.map(normaliseHeader));
  return IMPORT_COLUMNS.filter((c) => c.required).every((c) => have.has(normaliseHeader(c.header)));
}

/** Identity mapping for our own headers (a rewritten file sent back). */
export function ownMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalised = headers.map(normaliseHeader);
  for (const column of IMPORT_COLUMNS) {
    const at = normalised.indexOf(normaliseHeader(column.header));
    if (at >= 0) mapping[column.key] = at;
  }
  return mapping;
}

/**
 * The headers we can place without asking a model: an exact match on a synonym
 * first, then a header that *contains* one. A column is used once, and the most
 * specific synonym (the longest) wins, so « ville depart » is not claimed by
 * the bare « depart ».
 */
export function deterministicMapping(headers: string[]): ColumnMapping {
  const normalised = headers.map(normaliseHeader);
  const candidates: { key: ImportKey; index: number; score: number }[] = [];

  IMPORT_COLUMNS.forEach((column) => {
    normalised.forEach((header, index) => {
      if (!header) return;
      for (const synonym of column.synonyms) {
        if (header === synonym) candidates.push({ key: column.key, index, score: 1000 + synonym.length });
        else if (header.includes(synonym) && synonym.length >= 3)
          candidates.push({ key: column.key, index, score: synonym.length });
      }
    });
  });

  candidates.sort((a, b) => b.score - a.score);
  const mapping: ColumnMapping = {};
  const usedColumns = new Set<number>();
  for (const { key, index } of candidates) {
    if (mapping[key] !== undefined || usedColumns.has(index)) continue;
    mapping[key] = index;
    usedColumns.add(index);
  }
  return mapping;
}

/** The client's columns the mapping leaves unplaced, by header. */
export function unmappedHeaders(headers: string[], mapping: ColumnMapping): string[] {
  const used = new Set(Object.values(mapping));
  return headers.filter((_, index) => !used.has(index));
}

/** What a model may add to a mapping: only columns still free, only keys still empty. */
export function mergeModelMapping(
  base: ColumnMapping,
  headers: string[],
  proposed: Partial<Record<ImportKey, string | null>>
): ColumnMapping {
  const merged = { ...base };
  const used = new Set(Object.values(base));
  for (const key of IMPORT_KEYS) {
    const header = proposed[key];
    if (!header || merged[key] !== undefined) continue;
    const index = headers.findIndex((h, i) => h === header && !used.has(i));
    if (index < 0) continue;
    merged[key] = index;
    used.add(index);
  }
  return merged;
}

export type ImportValues = Partial<Record<ImportKey, string>>;

export function applyMapping(rows: string[][], mapping: ColumnMapping): ImportValues[] {
  return rows.map((cells) => {
    const values: ImportValues = {};
    for (const key of IMPORT_KEYS) {
      const index = mapping[key];
      // `toCsv` guards a cell a spreadsheet would read as a formula with a
      // leading apostrophe; our own rewritten file comes back with it.
      if (index !== undefined) values[key] = (cells[index] ?? "").trim().replace(/^'(?=[=+\-@])/, "");
    }
    return values;
  });
}

/** « 12,5 », « 1 250 », « 12.50 € » → a number, or null. */
export function parseNumber(text: string | undefined): number | null {
  if (!text) return null;
  const cleaned = text.replace(/[^\d,.-]/g, "").replace(/\s/g, "");
  if (!cleaned) return null;
  // « 1.250,50 » and « 1,250.50 »: the last separator is the decimal one.
  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  const decimal = Math.max(lastComma, lastDot);
  const normalised =
    decimal < 0
      ? cleaned
      : `${cleaned.slice(0, decimal).replace(/[.,]/g, "")}.${cleaned.slice(decimal + 1)}`;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

/** `YYYY-MM-DD`, `DD/MM/YYYY` or `DD-MM-YYYY` → a calendar day, or null. Day first, as in France. */
export function parseDay(text: string | undefined): { y: number; m: number; d: number } | null {
  if (!text) return null;
  const t = text.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  const fr = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(t);
  const [y, m, d] = iso ? [+iso[1], +iso[2], +iso[3]] : fr ? [+fr[3], +fr[2], +fr[1]] : [0, 0, 0];
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(y, m - 1, d);
  return check.getFullYear() === y && check.getMonth() === m - 1 && check.getDate() === d ? { y, m, d } : null;
}

const DAY_START_HOUR = 6;
const DAY_END_HOUR = 22;

/** A day as the « n'importe quand » window of `/create`: 06:00 to 22:00. */
function dayWindow(day: { y: number; m: number; d: number }) {
  return {
    from: new Date(day.y, day.m - 1, day.d, DAY_START_HOUR, 0, 0),
    until: new Date(day.y, day.m - 1, day.d, DAY_END_HOUR, 0, 0),
  };
}

export type RowResult =
  | { ok: true; input: Record<string, unknown> }
  | { ok: false; reason: string };

/**
 * One row as the `createListingSchema` input it would become — or the reason it
 * cannot. Nothing is guessed: a missing figure or day is returned as a reason.
 * The schema runs after this, in the service, and has the last word.
 */
export function rowToInput(values: ImportValues): RowResult {
  const title = values.title?.trim() ?? "";
  if (title.length < 2) return { ok: false, reason: "titre manquant" };

  const weightKg = parseNumber(values.weightKg);
  if (weightKg === null || weightKg <= 0) return { ok: false, reason: "poids manquant ou illisible" };

  const budgetEur = parseNumber(values.budgetEur);
  if (budgetEur === null || budgetEur <= 0) return { ok: false, reason: "budget manquant ou illisible" };

  const pickupDay = parseDay(values.pickupDate);
  if (!pickupDay) return { ok: false, reason: "date de retrait manquante ou illisible" };
  const dropoffDay = values.dropoffDate ? parseDay(values.dropoffDate) : pickupDay;
  if (!dropoffDay) return { ok: false, reason: "date de livraison illisible" };

  const pickupCity = values.pickupCity?.trim() ?? "";
  const dropoffCity = values.dropoffCity?.trim() ?? "";
  if (!pickupCity) return { ok: false, reason: "ville de départ manquante" };
  if (!dropoffCity) return { ok: false, reason: "ville d'arrivée manquante" };

  const pickup = dayWindow(pickupDay);
  const dropoff = dayWindow(dropoffDay);
  const quantity = parseNumber(values.quantity);

  return {
    ok: true,
    input: {
      title,
      description: values.description?.trim() ?? "",
      weightKg,
      quantity: quantity !== null && quantity >= 1 ? Math.round(quantity) : 1,
      pickup: {
        address: values.pickupAddress?.trim() ?? "",
        city: pickupCity,
        postalCode: values.pickupPostalCode?.trim() ?? "",
        locationType: "house",
      },
      dropoff: {
        address: values.dropoffAddress?.trim() ?? "",
        city: dropoffCity,
        postalCode: values.dropoffPostalCode?.trim() ?? "",
        locationType: "house",
      },
      pickupFrom: pickup.from,
      pickupUntil: pickup.until,
      dropoffFrom: dropoff.from,
      dropoffUntil: dropoff.until,
      budgetCents: Math.round(budgetEur * 100),
      publish: false,
    },
  };
}

/** Our file, with a « remarque » for each row that cannot become a draft. */
export function rewrittenCsv(rows: ImportValues[], remarks: (string | null)[]): string {
  const header = [...IMPORT_COLUMNS.map((c) => c.header), REMARK_HEADER];
  const body = rows.map((values, i) => [
    ...IMPORT_COLUMNS.map((c) => values[c.key] ?? ""),
    remarks[i] ?? "",
  ]);
  return toCsv(header, body);
}
