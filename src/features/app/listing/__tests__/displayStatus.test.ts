import { describe, expect, it } from "vitest";

import { awaitsChoice, displayStatus } from "../statusTone";

/** client_feedback_2026_10_21_spec.md §X1 — display only; the sweep still writes. */
const NOW = new Date("2026-10-24T12:00:00.000Z");

describe("displayStatus", () => {
  it("reads an open request past its deadline as expired", () => {
    expect(displayStatus({ status: "open", expiresAt: "2026-09-27T12:00:00.000Z" }, NOW)).toBe(
      "expired"
    );
  });

  it("leaves an open request inside its deadline open", () => {
    expect(displayStatus({ status: "open", expiresAt: "2026-10-30T00:00:00.000Z" }, NOW)).toBe(
      "open"
    );
  });

  it("never touches any other status", () => {
    expect(displayStatus({ status: "awarded", expiresAt: "2026-09-27T12:00:00.000Z" }, NOW)).toBe(
      "awarded"
    );
    expect(displayStatus({ status: "draft", expiresAt: null }, NOW)).toBe("draft");
  });

  /** expiry_rule_spec.md §2 */
  describe("a job whose bidding closed with offers waiting", () => {
    const closed = { status: "open" as const, expiresAt: "2026-10-24T09:00:00.000Z" };

    it("stays open while its pickup window is ahead", () => {
      const job = { ...closed, offersCount: 2, pickupUntil: "2026-10-24T18:00:00.000Z" };
      expect(awaitsChoice(job, NOW)).toBe(true);
      expect(displayStatus(job, NOW)).toBe("open");
    });

    it("reads expired with no offer", () => {
      const job = { ...closed, offersCount: 0, pickupUntil: "2026-10-24T18:00:00.000Z" };
      expect(awaitsChoice(job, NOW)).toBe(false);
      expect(displayStatus(job, NOW)).toBe("expired");
    });

    it("reads expired once the pickup window has ended", () => {
      const job = { ...closed, offersCount: 2, pickupUntil: "2026-10-24T11:00:00.000Z" };
      expect(displayStatus(job, NOW)).toBe("expired");
    });

    it("is not awaiting anything while bidding is still running", () => {
      const job = {
        status: "open" as const,
        expiresAt: "2026-10-30T00:00:00.000Z",
        offersCount: 2,
        pickupUntil: "2026-10-30T18:00:00.000Z",
      };
      expect(awaitsChoice(job, NOW)).toBe(false);
    });
  });
});
