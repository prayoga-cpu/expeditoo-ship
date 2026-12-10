import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Who may rate whom after a delivery. T20: on an escalated job the "client"
 * is the Expedion system account, which nobody signs into, so the carrier is
 * offered no rating there.
 */

vi.mock("@/server/dal/reviews.dal", () => ({
  reviewsDal: { checkExists: vi.fn().mockResolvedValue(false), create: vi.fn() },
}));
vi.mock("@/server/dal/shipments.dal", () => ({ shipmentsDal: { getOwnership: vi.fn() } }));
vi.mock("@/server/dal/carriers.dal", () => ({ carriersDal: {} }));
vi.mock("@/server/dal/users.dal", () => ({}));

import { reviewsDal } from "@/server/dal/reviews.dal";
import { shipmentsDal } from "@/server/dal/shipments.dal";
import { reviewsService } from "../reviews.service";

const run = (shipperId: string) => ({
  id: "s1",
  shipperId,
  carrierId: "carrier-1",
  driverId: null,
  status: "DELIVERED",
  listingId: "l1",
  offerId: "o1",
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.EXPEDION_SYSTEM_USER_ID = "expedion-system";
});

describe("reviewsService.canReview", () => {
  it("lets the carrier rate the client of a direct request", async () => {
    vi.mocked(shipmentsDal.getOwnership).mockResolvedValue(run("client-1") as never);

    await expect(reviewsService.canReview("carrier-1", "s1")).resolves.toEqual({
      canReview: true,
      role: "carrier",
      targetUserId: "client-1",
    });
  });

  it("offers the carrier no rating on an escalated job", async () => {
    vi.mocked(shipmentsDal.getOwnership).mockResolvedValue(run("expedion-system") as never);

    await expect(reviewsService.canReview("carrier-1", "s1")).resolves.toEqual({
      canReview: false,
      reason: "REVIEW_NOT_AVAILABLE",
    });
  });

  it("refuses the write too, not only the button", async () => {
    vi.mocked(shipmentsDal.getOwnership).mockResolvedValue(run("expedion-system") as never);

    await expect(
      reviewsService.createReview("carrier-1", { shipmentId: "s1", rating: 5 } as never)
    ).rejects.toMatchObject({ code: "REVIEW_NOT_AVAILABLE", status: 409 });
    expect(reviewsDal.create).not.toHaveBeenCalled();
  });
});
