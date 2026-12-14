import { describe, expect, it } from "vitest";

import { carrierSearchContactSchema, carrierSearchSchema } from "../carrier-search.dto";

describe("carrierSearchSchema", () => {
  it("accepts two towns, with or without a day", () => {
    expect(carrierSearchSchema.safeParse({ from: "Lyon", to: "Nice" }).success).toBe(true);
    expect(
      carrierSearchSchema.safeParse({ from: "Lyon", to: "Nice", date: "2026-12-20" }).success
    ).toBe(true);
  });

  it("refuses a missing or one-letter town and a malformed day", () => {
    expect(carrierSearchSchema.safeParse({ from: "L", to: "Nice" }).success).toBe(false);
    expect(carrierSearchSchema.safeParse({ from: "Lyon" }).success).toBe(false);
    expect(
      carrierSearchSchema.safeParse({ from: "Lyon", to: "Nice", date: "20/12/2026" }).success
    ).toBe(false);
  });

  it("upper-cases a country and refuses anything but two letters", () => {
    expect(carrierSearchSchema.parse({ from: "Lyon", to: "Gand", toCountry: "be" }).toCountry).toBe(
      "BE"
    );
    expect(
      carrierSearchSchema.safeParse({ from: "Lyon", to: "Gand", toCountry: "BEL" }).success
    ).toBe(false);
  });

  it("makes contact carry the whole search plus the match", () => {
    expect(carrierSearchContactSchema.safeParse({ from: "Lyon", to: "Nice" }).success).toBe(false);
    expect(
      carrierSearchContactSchema.safeParse({ from: "Lyon", to: "Nice", matchId: "r1" }).success
    ).toBe(true);
  });
});
