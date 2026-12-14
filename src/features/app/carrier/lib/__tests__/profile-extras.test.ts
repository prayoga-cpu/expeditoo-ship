import { describe, expect, it } from "vitest";

import { profileExtraRows } from "../profile-extras";

/** I1 — the optional extras of an application, as a reviewer reads them. */
const copy = {
  t: (key: string, values?: Record<string, string | number>) =>
    values ? `${key}:${Object.values(values).join(",")}` : key,
  languageName: (code: string) => code.toUpperCase(),
  formatEuros: (euros: number) => `${euros} €`,
};

describe("profileExtraRows", () => {
  it("shows nothing for an application that added nothing", () => {
    expect(profileExtraRows({}, copy)).toEqual([]);
    expect(profileExtraRows({ languages: [], areasServed: "", experienceYears: null, insured: null }, copy)).toEqual([]);
  });

  it("lists only what was answered, languages first", () => {
    const rows = profileExtraRows(
      { languages: ["fr", "en"], areasServed: "Lyon", experienceYears: 0, insured: true, insuranceAmountEur: 50000 },
      copy
    );
    expect(rows).toEqual([
      ["languages", "FR, EN"],
      ["areasServed", "Lyon"],
      // Zero years is an answer, not an absence.
      ["experienceYears", "yearsValue:0"],
      ["insured", "insuredAmount:50000 €"],
    ]);
  });

  it("says plainly « no insurance » and never invents an amount", () => {
    expect(profileExtraRows({ insured: false, insuranceAmountEur: 9000 }, copy)).toEqual([
      ["insured", "insuredOptions.no"],
    ]);
    expect(profileExtraRows({ insured: true }, copy)).toEqual([["insured", "insuredOptions.yes"]]);
  });
});
