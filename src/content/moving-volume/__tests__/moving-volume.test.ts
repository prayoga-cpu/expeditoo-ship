import { describe, expect, it } from "vitest";
import { parseRequestPrefill } from "@/features/app/create/prefill";
import {
  EXAMPLES,
  FAQ,
  ITEMS,
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  inventoryText,
  itemVolume,
  objectsVolume,
  quantity,
  requestHref,
  vehicleFor,
  volumeToPlan,
} from "..";

/** docs/specs/moving_volume_spec.md */
describe("the moving-volume calculator", () => {
  it("computes an item from the dimensions it prints", () => {
    const commode = ITEMS.find((i) => i.id === "commode")!;
    expect(itemVolume(commode)).toBeCloseTo(0.8 * 0.45 * 0.85, 6);
    const corner = ITEMS.find((i) => i.id === "canapeAngle")!;
    expect(itemVolume(corner)).toBeCloseTo((2.2 + 1.4) * 0.95 * 0.85, 6);
  });

  it("gives every item its own id and a household size", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const item of ITEMS) {
      expect(itemVolume(item), item.label).toBeGreaterThan(0.02);
      expect(itemVolume(item), item.label).toBeLessThan(3.5);
    }
  });

  it("adds 15 % and rounds up to the half cubic metre", () => {
    expect(volumeToPlan({})).toBe(0);
    expect(volumeToPlan({ armoireMontee: 1 })).toBe(1.5); // 1.2 × 1.15 = 1.38
    expect(volumeToPlan({ carton: 1 })).toBe(0.5);
  });

  it("keeps a typed quantity whole and within bounds", () => {
    expect([quantity("3"), quantity("2.9"), quantity("-4"), quantity("abc"), quantity(""), quantity(9999)]).toEqual([3, 2, 0, 0, 0, 200]);
  });

  it("orders the example homes by size, and names no van above 20 m³", () => {
    const volumes = EXAMPLES.map((e) => volumeToPlan(e.quantities));
    expect([...volumes].sort((a, b) => a - b)).toEqual(volumes);
    expect(vehicleFor(0)).toBeNull();
    expect(vehicleFor(3)).toContain("3 m³");
    expect(vehicleFor(3.5)).toContain("6 m³");
    expect(vehicleFor(20)).toContain("20 m³");
    expect(vehicleFor(20.5)).toBeNull();
  });

  it("opens a move whose title the request form accepts whole", () => {
    const url = new URL(requestHref(EXAMPLES[1].quantities), "https://example.test");
    expect(url.pathname).toBe("/create");
    expect(url.searchParams.get("type")).toBe("moving");
    const title = url.searchParams.get("title")!;
    expect(parseRequestPrefill({ title }, new Date("2026-12-30T12:00:00Z"))?.title).toBe(title);
    expect(requestHref({})).toBe("/create?type=moving");
  });

  it("lists only what was chosen", () => {
    const text = inventoryText({ carton: 10, velo: 0 });
    expect(text).toContain("10 × Carton standard");
    expect(text).not.toContain("Vélo");
    expect(objectsVolume({ carton: 10 })).toBeCloseTo(0.5775, 6);
  });

  it("follows the guides' rules on titles and claims", () => {
    expect(PAGE_TITLE.length).toBeLessThanOrEqual(75);
    expect(PAGE_DESCRIPTION.length).toBeLessThanOrEqual(160);
    const text = [PAGE_DESCRIPTION, ...FAQ.flatMap((f) => [f.question, f.answer])].join(" ");
    expect(text).not.toMatch(/\d+\s?(€|euros)|garanti|sans risque|100 ?%/i);
  });
});
