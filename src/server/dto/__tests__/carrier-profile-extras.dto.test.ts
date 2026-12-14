import { describe, expect, it } from "vitest";

import { upsertCarrierSchema } from "../carrier.dto";

/** I1 — optional extras on an application; none is required. */
const inHouse = {
  kind: "private",
  contactPhone: "+33612345678",
  addressLine: "12 rue de la Logistique",
  city: "Lyon",
  postalCode: "69000",
};

describe("an application's optional extras", () => {
  it("is valid without any of them", () => {
    expect(upsertCarrierSchema.safeParse(inHouse).success).toBe(true);
  });

  it("takes languages, areas, experience and insurance", () => {
    const parsed = upsertCarrierSchema.parse({
      ...inHouse,
      languages: ["fr", "ar"],
      areasServed: "  Île-de-France  ",
      experienceYears: 7,
      insured: true,
      insuranceAmountEur: 100000,
    });
    expect(parsed).toMatchObject({
      languages: ["fr", "ar"],
      areasServed: "Île-de-France",
      experienceYears: 7,
      insured: true,
      insuranceAmountEur: 100000,
    });
  });

  it("lets null clear a stored answer", () => {
    const parsed = upsertCarrierSchema.parse({
      ...inHouse,
      areasServed: null,
      experienceYears: null,
      insured: null,
      insuranceAmountEur: null,
    });
    expect(parsed).toMatchObject({ areasServed: null, experienceYears: null, insured: null });
  });

  it.each([
    ["a language outside the list", { languages: ["xx"] }],
    ["more than 60 years", { experienceYears: 61 }],
    ["a negative experience", { experienceYears: -1 }],
    ["a fractional experience", { experienceYears: 2.5 }],
    ["an insurance over 50 M€", { insuranceAmountEur: 50_000_001 }],
    ["a negative insurance", { insuranceAmountEur: -1 }],
    ["areas past 200 characters", { areasServed: "x".repeat(201) }],
  ])("refuses %s", (_label, patch) => {
    expect(upsertCarrierSchema.safeParse({ ...inHouse, ...patch }).success).toBe(false);
  });
});
