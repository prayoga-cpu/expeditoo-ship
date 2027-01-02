import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseRequestPrefill } from "@/features/app/create/prefill";
import { PUBLIC_PAGES } from "@/lib/seo/site";
import * as boxLabels from "../box-labels";
import { HUB_DESCRIPTION, HUB_PATH, HUB_TITLE, TOOLS } from "../free-tools";
import * as weight from "../volumetric-weight";

/** docs/specs/free_tools_spec.md §4 to §6 */
describe("volumetric weight", () => {
  it("follows both published rules", () => {
    expect(weight.volumetric(60, 40, 40, "parcel")).toBeCloseTo(19.2, 9);
    expect(weight.volumetric(60, 40, 30, "parcel")).toBeCloseTo(14.4, 9);
    expect(weight.volumetric(120, 80, 100, "road")).toBeCloseTo(319.68, 6); // DSV's own example
  });

  it("charges the higher weight, parcel by parcel", () => {
    const light = { ...weight.EXAMPLE, count: "2" };
    const heavy = { length: "30", width: "20", height: "20", weight: "12,5", count: "1" };
    expect(weight.total([light, heavy, weight.emptyParcel()], "parcel")).toMatchObject({ count: 3, real: 28.5, charged: 50.9 });
    expect(weight.readParcel({ ...light, height: "abc" }, "parcel")).toBeNull();
  });

  it("opens a request whose title arrives whole", () => {
    const title = new URL(weight.requestHref([weight.EXAMPLE], "parcel"), "https://example.test").searchParams.get("title")!;
    expect(title).toBe("1 colis, 0,1 m³, 8 kg");
    expect(parseRequestPrefill({ title }, new Date("2027-01-02T12:00:00Z"))?.title).toBe(title);
    expect(weight.requestHref([weight.emptyParcel()], "parcel")).toBe("/create");
  });
});

describe("box labels", () => {
  it("numbers every box, in its room and in the move", () => {
    const { total, list } = boxLabels.labels({ cuisine: { boxes: 2, fragile: 1 }, salon: { boxes: 1, fragile: 5 } });
    expect(total).toBe(3);
    expect(list.map((l) => [l.room, l.index, l.of, l.number, l.fragile])).toEqual([["Salon", 1, 1, 1, true], ["Cuisine", 1, 2, 2, true], ["Cuisine", 2, 2, 3, false]]);
  });

  it("stops at its limit, in pages of eight", () => {
    const { total, list } = boxLabels.labels({ salon: { boxes: 40, fragile: 0 }, cuisine: { boxes: 30, fragile: 0 } });
    expect([total, list.length]).toEqual([70, boxLabels.MAX_LABELS]);
    expect(boxLabels.labelsHtml(list, total, "").match(/<section/g)).toHaveLength(6);
    expect([boxLabels.whole("-3"), boxLabels.whole("x"), boxLabels.whole("2.7")]).toEqual([0, 0, 2]);
  });

  it("escapes the name that is printed", () => {
    const html = boxLabels.labelsHtml(boxLabels.labels(boxLabels.EXAMPLE).list, 14, "<img src=x>");
    expect(html).not.toContain("<img");
    expect(html).toContain("FRAGILE");
  });
});

describe("the hub", () => {
  it("lists pages that exist and are in the sitemap", () => {
    for (const path of [HUB_PATH, ...TOOLS.map((t) => t.href)]) {
      expect(existsSync(join(process.cwd(), "src/app/(marketing)", path, "page.tsx")), path).toBe(true);
      expect(PUBLIC_PAGES.map((p) => p.path as string), path).toContain(path);
    }
  });

  it("follows the guides' rules on titles and claims", () => {
    for (const page of [weight, boxLabels]) {
      expect(page.PAGE_TITLE.length).toBeLessThanOrEqual(75);
      expect(page.PAGE_DESCRIPTION.length).toBeLessThanOrEqual(160);
      const text = [page.PAGE_DESCRIPTION, ...page.LIMITS.flatMap((l) => [l.stops, l.next]), ...page.FAQ.flatMap((f) => [f.question, f.answer])].join(" ");
      expect(text).not.toMatch(/\d+\s?(€|euros)|garanti|sans risque|100 ?%/i);
    }
    expect(HUB_TITLE.length).toBeLessThanOrEqual(75);
    expect(HUB_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });
});
