import { describe, expect, it } from "vitest";
import { parseRequestPrefill } from "@/features/app/create/prefill";
import {
  FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_TITLE, TRAILER_ROWS, amount, emptyLine, palletMetres, readLine, requestHref, total,
} from "..";

/** docs/specs/free_tools_spec.md §2 */
const line = (over = {}) => ({ ...emptyLine(), ...over });

describe("the loading-metre calculator", () => {
  it("follows the published rule: length × width ÷ 2.4", () => {
    expect(palletMetres(120, 80)).toBeCloseTo(0.4, 9);
    expect(palletMetres(120, 100)).toBeCloseTo(0.5, 9);
    expect(total([line()]).volumetric).toBeCloseTo(700, 6); // 0.4 m × 1,750 kg
    expect(total([line({ stackable: true })]).volumetric).toBeNull();
  });

  it("adds formats, weights and the share of a trailer", () => {
    const sum = total([line({ count: "3", weight: "250" }), line({ format: "standard", count: "2", weight: "400,5" })]);
    expect(sum).toMatchObject({ pallets: 5, metres: 2.2, weight: 1551, missingWeight: false });
    expect(sum.share).toBeCloseTo(2.2 / 13.6, 6);
  });

  it("puts one stackable pallet out of two on the floor", () => {
    expect(total([line({ count: "4", stackable: true })]).metres).toBeCloseTo(0.8, 6);
    expect(total([line({ count: "3", stackable: true })]).metres).toBeCloseTo(0.8, 6);
  });

  it("counts nothing for a blank, unreadable or oversized line", () => {
    expect([amount("1 200,5"), amount("abc"), amount("-3"), amount("")]).toEqual([1200.5, 0, 0, 0]);
    expect(total([line({ count: "" }), line({ format: "custom" })]).metres).toBe(0);
    expect(readLine(line({ format: "custom", length: "300", width: "250" }))).toMatchObject({ tooBig: true, count: 0 });
    expect(readLine(line({ format: "custom", length: "230", width: "300" })).tooBig).toBe(false);
    expect(total([line({ count: "2" })]).missingWeight).toBe(true);
  });

  it("fills a trailer as the table says", () => {
    expect(TRAILER_ROWS.map((r) => r.pallets)).toEqual([34, 33, 26]);
  });

  it("opens a request whose title arrives whole", () => {
    const url = new URL(requestHref([line({ count: "3", weight: "500" })]), "https://example.test");
    const title = url.searchParams.get("title")!;
    expect(title).toBe("3 palettes 80 × 120 cm, 1,2 m de plancher, 1 500 kg");
    expect(parseRequestPrefill({ title }, new Date("2027-01-02T12:00:00Z"))?.title).toBe(title);
    expect(requestHref([line({ count: "" })])).toBe("/create");
  });

  it("follows the guides' rules on titles and claims", () => {
    expect(PAGE_TITLE.length).toBeLessThanOrEqual(75);
    expect(PAGE_DESCRIPTION.length).toBeLessThanOrEqual(160);
    const text = [PAGE_DESCRIPTION, ...LIMITS.flatMap((l) => [l.stops, l.next]), ...FAQ.flatMap((f) => [f.question, f.answer])].join(" ");
    expect(text).not.toMatch(/\d+\s?(€|euros)|garanti|sans risque|100 ?%/i);
  });
});
