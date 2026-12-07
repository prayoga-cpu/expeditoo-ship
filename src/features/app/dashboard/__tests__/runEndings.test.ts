import { describe, expect, it } from "vitest";
import { countUnreadRunEndings } from "../hooks/useDriverDashboard";

describe("countUnreadRunEndings — the red count of cancelled and withdrawn runs", () => {
  it("counts unread cancelled and withdrawn notices only", () => {
    expect(
      countUnreadRunEndings([
        { type: "shipment_cancelled", isRead: false },
        { type: "shipment_withdrawn", isRead: false },
        { type: "shipment_cancelled", isRead: true },
        { type: "message", isRead: false },
        { type: "shipment_assigned", isRead: false },
      ])
    ).toBe(2);
  });

  it("is zero with nothing to read", () => {
    expect(countUnreadRunEndings([])).toBe(0);
  });
});
