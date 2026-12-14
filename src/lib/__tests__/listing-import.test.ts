import { describe, expect, it } from "vitest";

import {
  applyMapping,
  deterministicMapping,
  detectDelimiter,
  isOwnFormat,
  mergeModelMapping,
  normaliseHeader,
  ownMapping,
  parseCsv,
  parseDay,
  parseNumber,
  rewrittenCsv,
  rowToInput,
  unmappedHeaders,
  IMPORT_COLUMNS,
} from "../listing-import";

describe("parseCsv", () => {
  it("reads quotes, doubled quotes, newlines in a cell and a BOM", () => {
    const rows = parseCsv('﻿a;b\r\n"x;y";"he said ""hi"""\r\n"l1\nl2";z\r\n');
    expect(rows).toEqual([["a", "b"], ["x;y", 'he said "hi"'], ["l1\nl2", "z"]]);
  });

  it("guesses the delimiter from the first line", () => {
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",");
    expect(detectDelimiter("a\tb\n1\t2")).toBe("\t");
    expect(detectDelimiter("a;b;c")).toBe(";");
  });

  it("drops blank lines", () => {
    expect(parseCsv("a;b\n\n;\n1;2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("numbers and days", () => {
  it.each([
    ["12,5", 12.5],
    ["1 250", 1250],
    ["1.250,50", 1250.5],
    ["1,250.50", 1250.5],
    ["45 €", 45],
    ["12.50 kg", 12.5],
  ])("reads %s", (text, value) => expect(parseNumber(text)).toBe(value));

  it("refuses what is not a number", () => {
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
  });

  it("reads ISO and day-first dates, and refuses an impossible one", () => {
    expect(parseDay("2026-12-24")).toEqual({ y: 2026, m: 12, d: 24 });
    expect(parseDay("24/12/2026")).toEqual({ y: 2026, m: 12, d: 24 });
    expect(parseDay("31/02/2026")).toBeNull();
    expect(parseDay("soon")).toBeNull();
  });
});

describe("mapping", () => {
  it("places French and English headers by synonym", () => {
    const headers = ["Désignation", "Poids (kg)", "Ville enlèvement", "Ville livraison", "Date enlèvement", "Prix", "Notes internes"];
    const mapping = deterministicMapping(headers);
    expect(mapping.title).toBe(0);
    expect(mapping.weightKg).toBe(1);
    expect(mapping.pickupCity).toBe(2);
    expect(mapping.dropoffCity).toBe(3);
    expect(mapping.pickupDate).toBe(4);
    expect(mapping.budgetEur).toBe(5);
    expect(unmappedHeaders(headers, mapping)).toEqual(["Notes internes"]);
  });

  it("does not let the bare « depart » take « ville depart »", () => {
    const mapping = deterministicMapping(["ville depart", "depart"]);
    expect(mapping.pickupCity).toBe(0);
  });

  it("uses a column once", () => {
    const mapping = deterministicMapping(["prix"]);
    expect(Object.values(mapping)).toEqual([0]);
  });

  it("recognises our own format and maps it by identity", () => {
    const headers = IMPORT_COLUMNS.map((c) => c.header);
    expect(isOwnFormat(headers)).toBe(true);
    expect(ownMapping(headers).budgetEur).toBe(headers.indexOf("budget_eur"));
    expect(isOwnFormat(["a", "b"])).toBe(false);
  });

  it("normalises accents and punctuation", () => {
    expect(normaliseHeader("Date d'Enlèvement")).toBe("date d enlevement");
  });

  it("takes from a model only a free column and a key still empty", () => {
    const headers = ["A", "B", "C"];
    const base = { title: 0 };
    const merged = mergeModelMapping(base, headers, {
      title: "B", // already placed
      weightKg: "A", // column already used
      budgetEur: "C",
      pickupCity: "Z", // not a header
      dropoffCity: null,
    });
    expect(merged).toEqual({ title: 0, budgetEur: 2 });
  });
});

const row = {
  title: "Canapé",
  weightKg: "40",
  pickupCity: "Lyon",
  pickupPostalCode: "69001",
  dropoffCity: "Bordeaux",
  dropoffPostalCode: "33000",
  pickupDate: "2026-12-24",
  budgetEur: "150,50",
};

describe("rowToInput", () => {
  it("builds the schema's input with a 06:00–22:00 day and cents", () => {
    const built = rowToInput(row);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const input = built.input as Record<string, unknown> & { pickupFrom: Date; pickupUntil: Date };
    expect(input.budgetCents).toBe(15050);
    expect(input.publish).toBe(false);
    expect(input.pickupFrom.getHours()).toBe(6);
    expect(input.pickupUntil.getHours()).toBe(22);
    expect(input.quantity).toBe(1);
  });

  it("answers the first reason a row cannot become a request, never a guess", () => {
    expect(rowToInput({ ...row, title: "" })).toEqual({ ok: false, reason: "titre manquant" });
    expect(rowToInput({ ...row, weightKg: "" })).toMatchObject({ ok: false });
    expect(rowToInput({ ...row, budgetEur: "0" })).toMatchObject({ ok: false });
    expect(rowToInput({ ...row, pickupDate: "demain" })).toMatchObject({ ok: false });
    expect(rowToInput({ ...row, dropoffCity: "" })).toMatchObject({ ok: false });
  });

  it("lets the delivery follow the pickup day when none is given", () => {
    const built = rowToInput(row);
    if (!built.ok) throw new Error("expected ok");
    const input = built.input as { pickupFrom: Date; dropoffFrom: Date };
    expect(input.dropoffFrom.getTime()).toBe(input.pickupFrom.getTime());
  });
});

describe("rewrittenCsv", () => {
  it("writes our headers, then a remark column, and can be read back by applyMapping", () => {
    const csv = rewrittenCsv([row, { ...row, title: "" }], [null, "titre manquant"]);
    const table = parseCsv(csv);
    expect(table[0]).toEqual([...IMPORT_COLUMNS.map((c) => c.header), "remarque"]);
    expect(table[2][table[0].length - 1]).toBe("titre manquant");
    const values = applyMapping(table.slice(1), ownMapping(table[0]));
    expect(values[0].title).toBe("Canapé");
    expect(values[0].budgetEur).toBe("150,50");
  });

  it("keeps a formula-looking cell inert and reads it back without the guard", () => {
    const csv = rewrittenCsv([{ ...row, title: "=SUM(A1)" }], [null]);
    expect(csv).toContain("'=SUM(A1)");
    const table = parseCsv(csv);
    const values = applyMapping(table.slice(1), ownMapping(table[0]));
    expect(values[0].title).toBe("=SUM(A1)");
  });
});
