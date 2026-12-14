import { describe, expect, it } from "vitest";

import { matchesStage, stagesFor } from "../stage-filter";

describe("delivery stages (U7)", () => {
  it("offers the running stages on the active tab and the ended ones on the past tab", () => {
    expect(stagesFor("active")).toEqual(["all", "preparing", "pickedUp", "inTransit"]);
    expect(stagesFor("past")).toEqual(["all", "delivered", "cancelled"]);
  });

  it("offers nothing on the calendar tab", () => {
    expect(stagesFor("calendar" as never)).toEqual([]);
  });

  it("« all » keeps every status", () => {
    for (const s of ["PENDING", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "CANCELLED"] as const) {
      expect(matchesStage(s, "all")).toBe(true);
    }
  });

  it("puts a run not yet collected under « en préparation »", () => {
    expect(matchesStage("PENDING", "preparing")).toBe(true);
    expect(matchesStage("ASSIGNED", "preparing")).toBe(true);
    expect(matchesStage("PICKED_UP", "preparing")).toBe(false);
  });

  it("matches one stage to one status family", () => {
    expect(matchesStage("PICKED_UP", "pickedUp")).toBe(true);
    expect(matchesStage("IN_TRANSIT", "pickedUp")).toBe(false);
    expect(matchesStage("IN_TRANSIT", "inTransit")).toBe(true);
    expect(matchesStage("DELIVERED", "delivered")).toBe(true);
    expect(matchesStage("CANCELLED", "delivered")).toBe(false);
    expect(matchesStage("CANCELLED", "cancelled")).toBe(true);
  });
});
