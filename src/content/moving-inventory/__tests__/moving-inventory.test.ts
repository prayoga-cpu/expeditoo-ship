import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseRequestPrefill } from "@/features/app/create/prefill";
import {
  FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_TITLE, PDF_PATH, XLSX_PATH, count, inventoryText, money, requestHref, summary, type Entry,
} from "..";

/** docs/specs/free_tools_spec.md §3 */
const entries: Entry[] = [
  { id: 1, room: "Cuisine", label: "Four", count: 1, value: 150.5 },
  { id: 2, room: "Salon", label: "Chaise", count: 4, value: 20 },
  { id: 3, room: "Salon", label: "Plante", count: 1, value: null },
];

describe("the moving inventory", () => {
  it("adds objects and values, and counts what has none", () => {
    expect(summary(entries)).toEqual({ objects: 6, value: 230.5, withoutValue: 1 });
  });

  it("reads what people type, and never turns a blank into zero", () => {
    expect([count("3"), count("0"), count("x"), count("5000")]).toEqual([3, 1, 1, 999]);
    expect([money("1 200,50"), money("80 €"), money(""), money("abc"), money("-5")]).toEqual([1200.5, 80, null, null, null]);
  });

  it("groups the copied list by room", () => {
    const text = inventoryText(entries);
    expect(text.indexOf("Salon :")).toBeLessThan(text.indexOf("Cuisine :"));
    expect(text).toContain("- 4 × Chaise");
    expect(text.replace(/\s/g, " ")).toContain("valeur estimée 230,50 €");
    expect(text).toContain("- 1 × Plante\n");
  });

  it("never puts a value in the public title", () => {
    const title = new URL(requestHref(entries), "https://example.test").searchParams.get("title")!;
    expect(title).toBe("Déménagement, 6 objets à transporter");
    expect(parseRequestPrefill({ title }, new Date("2027-01-02T12:00:00Z"))?.title).toBe(title);
    expect(requestHref([])).toBe("/create?type=moving");
  });

  it("offers files that exist", () => {
    for (const [path, magic] of [[XLSX_PATH, "PK"], [PDF_PATH, "%PDF"]]) {
      const file = join(process.cwd(), "public", path);
      expect(existsSync(file), path).toBe(true);
      expect(readFileSync(file).subarray(0, magic.length).toString()).toBe(magic);
    }
  });

  it("follows the guides' rules on titles and claims", () => {
    expect(PAGE_TITLE.length).toBeLessThanOrEqual(75);
    expect(PAGE_DESCRIPTION.length).toBeLessThanOrEqual(160);
    const text = [PAGE_DESCRIPTION, ...LIMITS.flatMap((l) => [l.stops, l.next]), ...FAQ.flatMap((f) => [f.question, f.answer])].join(" ");
    expect(text).not.toMatch(/\d+\s?(€|euros)|garanti|sans risque|100 ?%/i);
  });
});
