import { describe, expect, it } from "vitest";
import { fitsSizeCapacity } from "@/lib/cargo-size";

/** T15: does a job fit a trip declared « jusqu'à {size} »? */
describe("fitsSizeCapacity", () => {
  const box = (lengthCm: number, widthCm: number, heightCm: number) => ({
    lengthCm,
    widthCm,
    heightCm,
  });

  it("admits a load of exactly the declared size", () => {
    expect(fitsSizeCapacity(box(80, 60, 50), "m")).toBe(true);
  });

  it("admits any smaller size, and refuses a larger one", () => {
    expect(fitsSizeCapacity(box(20, 20, 20), "m")).toBe(true);
    expect(fitsSizeCapacity(box(81, 60, 50), "m")).toBe(false);
  });

  it("reads a load turned on its side as the same load", () => {
    expect(fitsSizeCapacity(box(50, 80, 60), "m")).toBe(true);
  });

  it("fits nothing past XXL into a declared size", () => {
    expect(fitsSizeCapacity(box(400, 200, 200), "xxl")).toBe(false);
  });

  it("excludes nothing without a capacity or without dimensions", () => {
    expect(fitsSizeCapacity(box(400, 200, 200), null)).toBe(true);
    expect(fitsSizeCapacity(box(400, 200, 200), undefined)).toBe(true);
    expect(
      fitsSizeCapacity({ lengthCm: null, widthCm: 10, heightCm: 10 }, "xs")
    ).toBe(true);
  });
});
