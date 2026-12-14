import { beforeEach, describe, expect, it, vi } from "vitest";

const { createListing, getClient } = vi.hoisted(() => ({
  createListing: vi.fn(),
  getClient: vi.fn(),
}));

vi.mock("@/server/services/listings.service", () => ({ listingsService: { createListing } }));
vi.mock("@/lib/ai/openai", () => ({
  getAssistantClient: getClient,
  assistantModels: () => ({ provider: "groq", model: "m", transcribeModel: "t" }),
}));

import { listingImportService, ListingImportError, validateRow } from "../listing-import.service";
import { parseCsv } from "@/lib/listing-import";

const FOREIGN =
  "Désignation;Poids;Ville enlèvement;CP enlèvement;Ville livraison;CP livraison;Date enlèvement;Prix;Notes internes\n" +
  "Canapé;40;Lyon;69001;Bordeaux;33000;2026-12-24;150;x\n" +
  "Table;;Lille;59000;Nantes;44000;2026-12-25;90;y\n" +
  "Vélo;12;Paris;7500;Tours;37000;2026-12-26;60;z\n";

beforeEach(() => {
  vi.clearAllMocks();
  getClient.mockReturnValue(null);
  createListing.mockImplementation(async () => ({ id: `d${createListing.mock.calls.length}` }));
});

describe("analyse", () => {
  it("maps a foreign file by synonyms, flags each bad row, and names the ignored column", async () => {
    const result = await listingImportService.analyse(FOREIGN);
    expect(result.valid).toBe(1);
    expect(result.invalid).toBe(2);
    expect(result.rows[1].problem).toBe("poids manquant ou illisible");
    expect(result.rows[2].problem).toBe("code postal de départ : code postal invalide");
    expect(result.ignoredColumns).toEqual(["Notes internes"]);
    expect(result.usedModel).toBe(false);
    expect(result.rows[0]).toMatchObject({ line: 2, title: "Canapé", from: "Lyon 69001" });
  });

  it("returns our format with the remark on the bad rows", async () => {
    const result = await listingImportService.analyse(FOREIGN);
    const table = parseCsv(result.csv);
    expect(table[0].slice(0, 3)).toEqual(["titre", "poids_kg", "quantite"]);
    expect(table[2][table[0].indexOf("remarque")]).toBe("poids manquant ou illisible");
    expect(table[1][table[0].indexOf("remarque")]).toBe("");
  });

  it("never sends more than the headers and three rows to the model", async () => {
    const create = vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ title: "Objet" }) } }],
    });
    getClient.mockReturnValue({ chat: { completions: { create } } });
    const file = "Objet;Masse;A;B;C;D\n" + Array.from({ length: 10 }, (_, i) => `o${i};1;a;b;c;d`).join("\n");
    const result = await listingImportService.analyse(file);
    expect(result.usedModel).toBe(true);
    const content = create.mock.calls[0][0].messages[1].content as string;
    expect(content).toContain("o2");
    expect(content).not.toContain("o3");
  });

  it("still answers when the model is down", async () => {
    getClient.mockReturnValue({ chat: { completions: { create: vi.fn().mockRejectedValue(new Error("down")) } } });
    const result = await listingImportService.analyse("a;b\n1;2\n");
    expect(result.valid).toBe(0);
  });

  it("refuses an empty file, a huge one and too many rows", async () => {
    await expect(listingImportService.analyse("a;b\n")).rejects.toMatchObject({ code: "FILE_EMPTY" });
    await expect(listingImportService.analyse("a".repeat(1_100_000))).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });
    const many = "titre;poids_kg\n" + "x;1\n".repeat(201);
    await expect(listingImportService.analyse(many)).rejects.toMatchObject({ code: "TOO_MANY_ROWS" });
  });
});

describe("confirm", () => {
  it("creates a draft per valid row of our file, never published, and reports the rest", async () => {
    const { csv } = await listingImportService.analyse(FOREIGN);
    const result = await listingImportService.confirm("user-1", csv);
    expect(result.created).toBe(1);
    expect(result.skipped.map((s) => s.line)).toEqual([3, 4]);
    expect(createListing).toHaveBeenCalledTimes(1);
    expect(createListing.mock.calls[0][0]).toBe("user-1");
    expect(createListing.mock.calls[0][1]).toMatchObject({ publish: false, title: "Canapé", budgetCents: 15000 });
  });

  it("refuses a foreign file: only our own format creates anything", async () => {
    await expect(listingImportService.confirm("u", FOREIGN)).rejects.toBeInstanceOf(ListingImportError);
    expect(createListing).not.toHaveBeenCalled();
  });

  it("keeps going when one row's creation fails", async () => {
    const good = "titre;poids_kg;ville_depart;code_postal_depart;ville_arrivee;code_postal_arrivee;date_retrait;budget_eur\n" +
      "Aaa;1;Lyon;69001;Nantes;44000;2026-12-24;50\nBbb;1;Lyon;69001;Nantes;44000;2026-12-24;50\n";
    createListing.mockRejectedValueOnce(new Error("boom"));
    const result = await listingImportService.confirm("u", good);
    expect(result.created).toBe(1);
    expect(result.skipped).toEqual([{ line: 2, problem: "boom" }]);
  });
});

describe("validateRow", () => {
  it("lets the schema refuse what the helper let through", () => {
    const { problem } = validateRow({
      title: "Table", weightKg: "1", pickupCity: "Lyon", pickupPostalCode: "ABC",
      dropoffCity: "Nantes", dropoffPostalCode: "44000", pickupDate: "2026-12-24", budgetEur: "50",
    });
    expect(problem).toBe("code postal de départ : code postal invalide");
  });
});
