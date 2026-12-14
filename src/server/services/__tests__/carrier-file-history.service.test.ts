import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.hoisted(() => vi.fn());
vi.mock("@/server/dal/carrier-file-events.dal", () => ({
  carrierFileEventsDal: { insert },
}));

import { carrierFileHistory, diffTracked } from "../carrier-file-history.service";

beforeEach(() => {
  insert.mockReset().mockResolvedValue(undefined);
});

describe("diffTracked (C18)", () => {
  it("reports only the tracked fields that moved, with from and to", () => {
    expect(
      diffTracked(
        { companyName: "A", siret: "123", city: "Lyon" },
        { companyName: "A", siret: "456", city: "Lyon" }
      )
    ).toEqual([{ field: "siret", from: "123", to: "456" }]);
  });

  it("treats blank, null and undefined as the same nothing", () => {
    expect(diffTracked({ contactPhone: "  " }, { contactPhone: null })).toEqual([]);
    expect(diffTracked({}, { addressLine: undefined })).toEqual([]);
  });

  it("ignores surrounding whitespace", () => {
    expect(diffTracked({ city: "Lyon" }, { city: " Lyon " })).toEqual([]);
  });

  it("records a field filled in for the first time", () => {
    expect(diffTracked({ postalCode: null }, { postalCode: "69001" })).toEqual([
      { field: "postalCode", from: null, to: "69001" },
    ]);
  });
});

describe("carrierFileHistory", () => {
  it("writes the event with its actor and reason", async () => {
    await carrierFileHistory.record("c1", "suspended", { actorId: "u9", reason: "docs" });
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        carrierId: "c1",
        type: "suspended",
        actorId: "u9",
        reason: "docs",
        changes: [],
      })
    );
  });

  it("never throws: a failed history write must not undo the transition", async () => {
    insert.mockRejectedValue(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(carrierFileHistory.record("c1", "approved")).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("records details_changed only when something moved", async () => {
    await carrierFileHistory.recordChanges("c1", { city: "Lyon" }, { city: "Lyon" });
    expect(insert).not.toHaveBeenCalled();
    await carrierFileHistory.recordChanges("c1", { city: "Lyon" }, { city: "Nice" }, "u1");
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "details_changed",
        actorId: "u1",
        changes: [{ field: "city", from: "Lyon", to: "Nice" }],
      })
    );
  });
});
