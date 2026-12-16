import { describe, it, expect, vi, beforeEach } from "vitest";

// The pin lookup reaches Nominatim; these suites test their own service, so it
// hands the listing back as it is (listing-pins.service.test.ts covers it).
vi.mock("@/server/services/listing-pins.service", () => ({
  listingPinsService: { ensurePins: async <T,>(listing: T) => listing },
}));
vi.mock("@/db", () => ({
  db: {
    // Runs the callback immediately with a stub tx: the transaction boundary
    // itself is a database guarantee, so what is asserted here is the sequence
    // of writes inside it, not the atomicity.
    transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb({})),
  },
}));
vi.mock("@/server/dal/offers.dal", () => ({ offersDal: {} }));
vi.mock("@/server/dal/listings.dal", () => ({ listingsDal: {} }));
vi.mock("@/server/dal/thread-offers.dal", () => ({
  threadOffersDal: { withdrawByOfferId: vi.fn(async () => []) },
}));
vi.mock("@/server/dal/carriers.dal", () => ({ carriersDal: {} }));
vi.mock("@/server/dal/users.dal", () => ({ userHasRole: vi.fn() }));
vi.mock("@/server/services/notifications.service", () => ({
  notificationsService: { createNotification: vi.fn().mockResolvedValue({}) },
}));
vi.mock("@/server/services/requester-alerts.service", () => ({
  requesterAlertsService: { onOfferEvent: vi.fn().mockResolvedValue({ email: true }) },
}));
vi.mock("@/server/services/payments.service", () => ({
  paymentsService: {
    chargeForShipment: vi.fn(),
    refundForShipment: vi.fn().mockResolvedValue({}),
  },
}));
vi.mock("@/server/services/expedion-bridge.service", () => ({
  expedionBridgeService: { onOfferAccepted: vi.fn() },
  notifyExpedion: vi.fn(),
}));

import { offersService, OfferError } from "../offers.service";
import { offersDal } from "@/server/dal/offers.dal";
import { listingsDal } from "@/server/dal/listings.dal";
import { threadOffersDal } from "@/server/dal/thread-offers.dal";
import { carriersDal } from "@/server/dal/carriers.dal";
import { userHasRole } from "@/server/dal/users.dal";
import { paymentsService } from "@/server/services/payments.service";
import { requesterAlertsService } from "@/server/services/requester-alerts.service";
import {
  TIME_SLOTS,
  slotInterval,
  toDayString,
  type TimeSlot,
} from "@/lib/availability-window";

// ========================================
// Fixtures
// ========================================

const HOUR = 60 * 60 * 1000;
const soon = (ms: number) => new Date(Date.now() + ms);

const listing = (over: Record<string, unknown> = {}) => ({
  id: "job-1",
  shipperId: "shipper-1",
  status: "open",
  title: "Sofa to Lyon",
  weightKg: 80,
  lengthCm: 200,
  widthCm: 90,
  heightCm: 80,
  budgetCents: 20_000,
  isFlexible: false,
  pickupFrom: soon(24 * HOUR),
  pickupUntil: soon(32 * HOUR),
  dropoffFrom: soon(56 * HOUR),
  dropoffUntil: soon(64 * HOUR),
  expiresAt: soon(18 * HOUR),
  acceptedOfferId: null,
  pickupLat: 48.86,
  pickupLng: 2.35,
  pickupAddress: "1 rue de Rivoli",
  dropoffLat: 45.76,
  dropoffLng: 4.84,
  dropoffAddress: "2 place Bellecour",
  shipper: { stripeCustomerId: "cus_1" },
  ...over,
});

const vehicle = (over: Record<string, unknown> = {}) => ({
  id: "veh-1",
  carrierId: "carrier-co-1",
  maxWeightKg: 1000,
  maxLengthCm: 400,
  maxWidthCm: 200,
  maxHeightCm: 200,
  ...over,
});

const TZ = new Date().getTimezoneOffset();

/**
 * The first `(day, time of day)` pair overlapping a window.
 *
 * The listing fixture's window is relative to the moment the suite runs, so a
 * hardcoded "25 August, morning" would pass or fail depending on the hour of
 * the day — and the vocabulary has no slot between 22:00 and 06:00, so the
 * right slot is not always the obvious one either.
 */
function slotWithin(from: Date, until: Date): { day: string; slot: TimeSlot } {
  for (let ahead = 0; ahead <= 1; ahead++) {
    const day = toDayString(new Date(from.getTime() + ahead * 24 * HOUR));
    for (const slot of TIME_SLOTS) {
      const { start, end } = slotInterval(day, slot, TZ);
      if (start < until && end > from) return { day, slot };
    }
  }
  throw new Error("no slot overlaps this window");
}

/** A slot days clear of the fixture's window, whatever the clock says. */
const slotOutside = () => ({
  day: toDayString(soon(80 * HOUR)),
  slot: "morning" as TimeSlot,
});

const offerInput = (over: Record<string, unknown> = {}) => ({
  vehicleId: "veh-1",
  priceCents: 18_000,
  slots: [slotWithin(soon(24 * HOUR), soon(32 * HOUR))],
  deliveryLeadDays: 0,
  tzOffset: TZ,
  message: "Can do this easily",
  ...over,
});

function approvedCarrier() {
  vi.mocked(carriersDal).getByUserId = vi
    .fn()
    .mockResolvedValue({ id: "carrier-co-1", status: "approved" });
}

beforeEach(() => {
  vi.clearAllMocks();
  approvedCarrier();
  Object.assign(carriersDal, {
    getVehicleById: vi.fn().mockResolvedValue(vehicle()),
  });
  Object.assign(listingsDal, {
    getById: vi.fn().mockResolvedValue(listing()),
  });
  Object.assign(offersDal, {
    getLiveByCarrierAndListing: vi.fn().mockResolvedValue(undefined),
    create: vi.fn(async (row) => row),
    createSlots: vi.fn(async (rows) => rows),
    incrementListingOffersCount: vi.fn(),
  });
});

/** Runs `fn` and returns the OfferError code it threw. */
async function codeFrom(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
  } catch (error) {
    if (error instanceof OfferError) return error.code;
    throw error;
  }
  throw new Error("expected the call to throw");
}

// ========================================
// Submit — docs/specs/offers_engine_spec.md §3
// ========================================

describe("offersService.submitOffer", () => {
  it("creates a pending offer and bumps the job's offer count", async () => {
    const offer = await offersService.submitOffer("carrier-1", "job-1", offerInput());

    expect(offer.status).toBe("pending");
    expect(offer.priceCents).toBe(18_000);
    expect(offersDal.incrementListingOffersCount).toHaveBeenCalledWith(
      "job-1",
      1,
      expect.anything()
    );
  });

  it("emails the requester about the new offer, and survives the mail failing", async () => {
    await offersService.submitOffer("carrier-1", "job-1", offerInput());
    expect(requesterAlertsService.onOfferEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "received",
        listing: expect.objectContaining({ id: "job-1", shipperId: "shipper-1" }),
        detail: expect.stringContaining("propose 180,00"),
      })
    );

    vi.mocked(requesterAlertsService.onOfferEvent).mockRejectedValueOnce(new Error("resend down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      offersService.submitOffer("carrier-1", "job-1", offerInput())
    ).resolves.toMatchObject({ status: "pending" });
    spy.mockRestore();
  });

  it("rejects a carrier whose application is not approved", async () => {
    Object.assign(carriersDal, {
      getByUserId: vi.fn().mockResolvedValue({ id: "c", status: "submitted" }),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("CARRIER_NOT_APPROVED");
  });

  it("rejects a user with no carrier account at all", async () => {
    Object.assign(carriersDal, { getByUserId: vi.fn().mockResolvedValue(undefined) });

    expect(await codeFrom(() => offersService.submitOffer("nobody", "job-1", offerInput())))
      .toBe("CARRIER_NOT_APPROVED");
  });

  it("stops a shipper bidding on their own job", async () => {
    expect(await codeFrom(() => offersService.submitOffer("shipper-1", "job-1", offerInput())))
      .toBe("CANNOT_BID_OWN_LISTING");
  });

  it("rejects a vehicle belonging to another carrier", async () => {
    Object.assign(carriersDal, {
      getVehicleById: vi.fn().mockResolvedValue(vehicle({ carrierId: "someone-else" })),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("VEHICLE_NOT_OWNED");
  });

  it("takes only the budget on a fixed-price request (fixed_price_spec.md §3)", async () => {
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing({ isFixedPrice: true })),
    });

    expect(
      await codeFrom(() =>
        offersService.submitOffer("carrier-1", "job-1", offerInput({ priceCents: 19_000 }))
      )
    ).toBe("PRICE_FIXED");
    await expect(
      offersService.submitOffer("carrier-1", "job-1", offerInput({ priceCents: 20_000 }))
    ).resolves.toBeDefined();
  });

  it("refuses to bid on a job that is not open", async () => {
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing({ status: "awarded" })),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("LISTING_NOT_OPEN");
  });

  it("refuses to bid after the bidding window closed", async () => {
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing({ expiresAt: soon(-HOUR) })),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("LISTING_EXPIRED");
  });

  it("allows only one live offer per carrier per job", async () => {
    Object.assign(offersDal, {
      getLiveByCarrierAndListing: vi.fn().mockResolvedValue({ id: "existing" }),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("OFFER_ALREADY_EXISTS");
  });

  it("rejects a vehicle that cannot carry the weight", async () => {
    Object.assign(carriersDal, {
      getVehicleById: vi.fn().mockResolvedValue(vehicle({ maxWeightKg: 50 })),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("VEHICLE_CAPACITY_WEIGHT");
  });

  it("rejects a vehicle too small for the load", async () => {
    Object.assign(carriersDal, {
      getVehicleById: vi.fn().mockResolvedValue(vehicle({ maxLengthCm: 100 })),
    });

    expect(await codeFrom(() => offersService.submitOffer("carrier-1", "job-1", offerInput())))
      .toBe("VEHICLE_CAPACITY_DIMENSIONS");
  });

  it("ignores dimensions the shipper never gave", async () => {
    Object.assign(listingsDal, {
      getById: vi
        .fn()
        .mockResolvedValue(listing({ lengthCm: null, widthCm: null, heightCm: null })),
    });
    Object.assign(carriersDal, {
      getVehicleById: vi.fn().mockResolvedValue(vehicle({ maxLengthCm: 10 })),
    });

    await expect(
      offersService.submitOffer("carrier-1", "job-1", offerInput())
    ).resolves.toBeDefined();
  });

  it("rejects a slot outside the shipper's window", async () => {
    expect(
      await codeFrom(() =>
        offersService.submitOffer(
          "carrier-1",
          "job-1",
          offerInput({ slots: [slotOutside()] })
        )
      )
    ).toBe("PICKUP_OUTSIDE_WINDOW");
  });

  // Several precise dates (R14): the pair is their envelope, and a day
  // between two of them is inside the envelope and inside no date.
  describe("a request naming several pickup dates", () => {
    const first = { from: soon(24 * HOUR), until: soon(32 * HOUR) };
    const last = { from: soon(8 * 24 * HOUR), until: soon(8 * 24 * HOUR + 8 * HOUR) };
    const named = () =>
      listing({
        pickupFrom: first.from,
        pickupUntil: last.until,
        dropoffFrom: soon(10 * 24 * HOUR),
        dropoffUntil: soon(11 * 24 * HOUR),
        expiresAt: soon(18 * HOUR),
        pickupWindows: [first, last].map((span) => ({
          from: span.from.toISOString(),
          until: span.until.toISOString(),
        })),
      });

    it("refuses a slot between two of them", async () => {
      Object.assign(listingsDal, { getById: vi.fn().mockResolvedValue(named()) });

      expect(
        await codeFrom(() =>
          offersService.submitOffer(
            "carrier-1",
            "job-1",
            offerInput({ slots: [slotWithin(soon(4 * 24 * HOUR), soon(4 * 24 * HOUR + 8 * HOUR))] })
          )
        )
      ).toBe("PICKUP_OUTSIDE_WINDOW");
    });

    it("accepts a slot on the later one", async () => {
      Object.assign(listingsDal, { getById: vi.fn().mockResolvedValue(named()) });

      await expect(
        offersService.submitOffer(
          "carrier-1",
          "job-1",
          offerInput({ slots: [slotWithin(last.from, last.until)] })
        )
      ).resolves.toBeDefined();
    });
  });

  it("permits a slot outside the window when the job is flexible", async () => {
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing({ isFlexible: true })),
    });

    await expect(
      offersService.submitOffer(
        "carrier-1",
        "job-1",
        offerInput({ slots: [slotOutside()] })
      )
    ).resolves.toBeDefined();
  });

  // The budget is an expectation, not a cap (ROADMAP.md §1).
  it("accepts a bid above the shipper's budget", async () => {
    const offer = await offersService.submitOffer(
      "carrier-1",
      "job-1",
      offerInput({ priceCents: 50_000 })
    );

    expect(offer.priceCents).toBe(50_000);
  });
});

// ========================================
// Withdraw — §4
// ========================================

describe("offersService.withdrawOffer", () => {
  beforeEach(() => {
    Object.assign(offersDal, {
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        carrierId: "carrier-1",
        listingId: "job-1",
        status: "pending",
      }),
      updateStatus: vi.fn(async (id, status) => ({ id, status })),
      incrementListingOffersCount: vi.fn(),
    });
  });

  it("withdraws and decrements the job's offer count", async () => {
    const result = await offersService.withdrawOffer("carrier-1", "offer-1");

    expect(result.status).toBe("withdrawn");
    expect(offersDal.incrementListingOffersCount).toHaveBeenCalledWith(
      "job-1",
      -1,
      expect.anything()
    );
  });

  it("closes the chat card that carries the bid (2.101.0, B4)", async () => {
    // A card left « pending » for a dead bid stopped the next bid from posting
    // a card and made a chat offer answer THREAD_OFFER_LIVE.
    await offersService.withdrawOffer("carrier-1", "offer-1");

    expect(threadOffersDal.withdrawByOfferId).toHaveBeenCalledWith("offer-1", expect.anything());
  });

  it("refuses to withdraw someone else's offer", async () => {
    expect(await codeFrom(() => offersService.withdrawOffer("intruder", "offer-1")))
      .toBe("FORBIDDEN");
  });

  it("refuses to withdraw an offer that already won", async () => {
    Object.assign(offersDal, {
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        carrierId: "carrier-1",
        listingId: "job-1",
        status: "accepted",
      }),
    });

    expect(await codeFrom(() => offersService.withdrawOffer("carrier-1", "offer-1")))
      .toBe("OFFER_NOT_PENDING");
  });
});

// ========================================
// Accept — §5, the money path
// ========================================

describe("offersService.acceptOffer", () => {
  const winning = {
    id: "offer-1",
    listingId: "job-1",
    carrierId: "carrier-1",
    priceCents: 18_000,
    estimatedPickup: soon(25 * HOUR),
    estimatedDelivery: soon(48 * HOUR),
    slots: [],
    status: "pending",
  };

  beforeEach(() => {
    Object.assign(offersDal, {
      getById: vi.fn().mockResolvedValue({ ...winning }),
      getByIdForUpdate: vi.fn().mockResolvedValue({ ...winning }),
      updateSchedule: vi.fn(async (id, schedule) => ({ ...winning, ...schedule })),
      updateStatus: vi.fn(async (id, status) => ({ id, status })),
      setPendingStatusForListing: vi
        .fn()
        .mockResolvedValue([{ id: "offer-2", carrierId: "carrier-2" }]),
    });
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing()),
      getByIdForUpdate: vi.fn().mockResolvedValue(listing()),
      update: vi.fn(),
      createShipment: vi.fn(async (row) => row),
      getShipmentByOfferId: vi.fn().mockResolvedValue({ id: "ship-existing" }),
    });
    vi.mocked(paymentsService.chargeForShipment).mockResolvedValue({
      payment: { id: "pay-1" },
    } as never);
  });

  it("awards the job, rejects the rivals and creates the shipment", async () => {
    const result = await offersService.acceptOffer("shipper-1", "offer-1");

    expect(offersDal.updateStatus).toHaveBeenCalledWith(
      "offer-1",
      "accepted",
      expect.anything()
    );
    expect(offersDal.setPendingStatusForListing).toHaveBeenCalledWith(
      "job-1",
      "rejected",
      expect.anything(),
      "offer-1"
    );
    expect(listingsDal.update).toHaveBeenCalledWith(
      "job-1",
      { status: "awarded", acceptedOfferId: "offer-1" },
      expect.anything()
    );
    expect(result.shipment).toBeDefined();
    expect(result.shipment!.carrierId).toBe("carrier-1");
    expect(result.shipment!.priceCents).toBe(18_000);
    expect(result.alreadyAccepted).toBe(false);
  });

  it("copies the route onto the shipment so later edits cannot rewrite it", async () => {
    const { shipment } = await offersService.acceptOffer("shipper-1", "offer-1");

    expect(shipment).toBeDefined();
    expect(shipment!.pickupAddress).toBe("1 rue de Rivoli");
    expect(shipment!.dropoffAddress).toBe("2 place Bellecour");
  });

  it("refuses to award a listing with no map pin — a shipment needs a real point to navigate to", async () => {
    Object.assign(listingsDal, {
      getByIdForUpdate: vi
        .fn()
        .mockResolvedValue(listing({ pickupLat: null, pickupLng: null })),
    });

    expect(await codeFrom(() => offersService.acceptOffer("shipper-1", "offer-1")))
      .toBe("COORDINATES_REQUIRED");
    expect(listingsDal.createShipment).not.toHaveBeenCalled();
  });

  it("only lets the job's own shipper accept", async () => {
    expect(await codeFrom(() => offersService.acceptOffer("someone-else", "offer-1")))
      .toBe("FORBIDDEN_NOT_SHIPPER");
  });

  // An escalated Expedion job is owned by a system account nobody signs into,
  // so the shipper-only rule above would make it permanently unawardable. An
  // operator awards in the client's place - but only on jobs from that inlet.
  describe("on an escalated Expedion job", () => {
    const expedionListing = () =>
      listing({ shipperId: "expedion-system", origin: "expedion" });

    beforeEach(() => {
      Object.assign(listingsDal, {
        getById: vi.fn().mockResolvedValue(expedionListing()),
        getByIdForUpdate: vi.fn().mockResolvedValue(expedionListing()),
      });
    });

    it("lets an operator award it", async () => {
      vi.mocked(userHasRole).mockImplementation(
        async (_id, role) => role === "operator"
      );

      const { shipment } = await offersService.acceptOffer("op-1", "offer-1");
      expect(shipment).toBeTruthy();
    });

    it("lets an admin award it", async () => {
      vi.mocked(userHasRole).mockImplementation(
        async (_id, role) => role === "admin"
      );

      const { shipment } = await offersService.acceptOffer("admin-1", "offer-1");
      expect(shipment).toBeTruthy();
    });

    it("refuses anyone without an operating role", async () => {
      vi.mocked(userHasRole).mockResolvedValue(false);

      expect(await codeFrom(() => offersService.acceptOffer("driver-9", "offer-1")))
        .toBe("FORBIDDEN_NOT_OPERATOR");
    });

    // The operator clicked; the system account owns the job and therefore the
    // money. Charging the operator would be a real-world billing error.
    it("bills the listing's shipper, not the operator who clicked", async () => {
      vi.mocked(userHasRole).mockResolvedValue(true);

      await offersService.acceptOffer("op-1", "offer-1");

      expect(paymentsService.chargeForShipment).toHaveBeenCalledWith(
        expect.objectContaining({ shipperId: "expedion-system" })
      );
    });

    // The client paid in Expedion when they accepted the quote. Charging here
    // would be a second debit — and could not succeed anyway, since the system
    // account that owns the listing has no card
    // (docs/specs/payment_at_booking_spec.md §2.1).
    it("records the money as taken elsewhere rather than charging again", async () => {
      vi.mocked(userHasRole).mockResolvedValue(true);

      await offersService.acceptOffer("op-1", "offer-1");

      expect(paymentsService.chargeForShipment).toHaveBeenCalledWith(
        expect.objectContaining({ source: "expedion" })
      );
    });
  });

  // A direct listing must not gain an operator escape hatch.
  it("does not let an operator award a direct job", async () => {
    vi.mocked(userHasRole).mockResolvedValue(true);

    expect(await codeFrom(() => offersService.acceptOffer("op-1", "offer-1")))
      .toBe("FORBIDDEN_NOT_SHIPPER");
  });

  it("is idempotent: re-accepting returns the same shipment", async () => {
    Object.assign(offersDal, {
      getById: vi.fn().mockResolvedValue({ ...winning, status: "accepted" }),
    });

    const result = await offersService.acceptOffer("shipper-1", "offer-1");

    expect(result.alreadyAccepted).toBe(true);
    expect(result.shipment).toEqual({ id: "ship-existing" });
    expect(listingsDal.createShipment).not.toHaveBeenCalled();
  });

  // The concurrency guarantee: the second accept sees acceptedOfferId inside
  // the lock and loses.
  it("refuses a second award once the job is taken", async () => {
    Object.assign(listingsDal, {
      getByIdForUpdate: vi
        .fn()
        .mockResolvedValue(listing({ acceptedOfferId: "offer-2" })),
    });

    expect(await codeFrom(() => offersService.acceptOffer("shipper-1", "offer-1")))
      .toBe("LISTING_ALREADY_AWARDED");
  });

  it("refuses to award work to a carrier suspended after bidding", async () => {
    Object.assign(carriersDal, {
      getByUserId: vi.fn().mockResolvedValue({ id: "c", status: "suspended" }),
    });

    expect(await codeFrom(() => offersService.acceptOffer("shipper-1", "offer-1")))
      .toBe("CARRIER_NO_LONGER_APPROVED");
  });

  it("returns the job to the marketplace when payment authorisation fails", async () => {
    vi.mocked(paymentsService.chargeForShipment).mockRejectedValue(
      new Error("card declined")
    );
    const compensate = vi
      .spyOn(offersService, "compensateFailedAward")
      .mockResolvedValue(undefined);

    await expect(
      offersService.acceptOffer("shipper-1", "offer-1")
    ).rejects.toThrow("card declined");

    expect(compensate).toHaveBeenCalledWith("job-1", "offer-1", ["offer-2"]);
    compensate.mockRestore();
  });

  it("charges the winning bid, not the shipper's budget", async () => {
    await offersService.acceptOffer("shipper-1", "offer-1");

    expect(paymentsService.chargeForShipment).toHaveBeenCalledWith(
      expect.objectContaining({ amountCents: 18_000 })
    );
  });

  it("takes the money from the poster, on their own card", async () => {
    await offersService.acceptOffer("shipper-1", "offer-1");

    expect(paymentsService.chargeForShipment).toHaveBeenCalledWith(
      expect.objectContaining({ source: "stripe", shipperId: "shipper-1" })
    );
  });

  // What `POST /api/offers/:id/accept` hands the browser (spec §5): the offer
  // as a row and the shipment by id. `acceptOffer` itself keeps the shipment
  // for `assignDirect`, as the tests above read it.
  describe("as the accept route answers it", () => {
    it("is the offer and the shipment's id — no rival bid, no payment row", async () => {
      Object.assign(offersDal, {
        setPendingStatusForListing: vi.fn().mockResolvedValue([RIVAL]),
      });
      vi.mocked(paymentsService.chargeForShipment).mockResolvedValue({
        id: "pay-1",
        commissionCents: 18_000,
        stripePaymentIntentId: "pi_123",
      } as never);

      const result = await offersService.acceptOfferForCaller("shipper-1", "offer-1");

      expect(Object.keys(result).sort()).toEqual(["alreadyAccepted", "offer", "shipment"]);
      expect(result.offer).toMatchObject({ id: "offer-1", status: "accepted" });
      expect(result.shipment).toEqual({ id: expect.any(String) });
      expect(result.alreadyAccepted).toBe(false);
      expect(JSON.stringify(result)).not.toMatch(
        /rival-carrier|rival-van|06 11 22 33 44|commissionCents|pi_123|rue de Rivoli/
      );
    });

    it("answers a repeat the same way: no carrier account, no plate", async () => {
      // A stale tab, a double submit, a retry after a lost answer. The offer is
      // re-read with the carrier's whole `user` row and the vehicle beside it.
      Object.assign(offersDal, {
        getById: vi.fn().mockResolvedValue({
          ...winning,
          status: "accepted",
          carrier: {
            id: "carrier-1",
            name: "Transports Martin",
            email: "martin@example.com",
            stripeAccountId: "acct_martin",
            stripeCustomerId: "cus_martin",
          },
          vehicle: { id: "veh-1", make: "Renault", plateNumber: "AB-123-CD" },
        }),
      });

      const result = await offersService.acceptOfferForCaller("shipper-1", "offer-1");

      expect(result.alreadyAccepted).toBe(true);
      expect(result.shipment).toEqual({ id: "ship-existing" });
      expect(result.offer).toMatchObject({ id: "offer-1", priceCents: 18_000 });
      expect(result.offer).not.toHaveProperty("carrier");
      expect(result.offer).not.toHaveProperty("vehicle");
      expect(result.offer).not.toHaveProperty("slots");
      expect(JSON.stringify(result)).not.toMatch(
        /martin@example\.com|acct_martin|cus_martin|AB-123-CD/
      );
    });
  });
});

/** A bid the award rejects: someone else's price, words and van. */
const RIVAL = {
  id: "offer-2",
  carrierId: "rival-carrier",
  vehicleId: "rival-van",
  priceCents: 14_500,
  message: "Dispo demain, appelez-moi au 06 11 22 33 44",
  status: "rejected",
};

// ========================================
// Visibility — §6
// ========================================

describe("offersService.getOffersForViewer", () => {
  const rows = [
    { id: "o1", carrierId: "carrier-1", priceCents: 15_000, carrier: { rating: 3 } },
    { id: "o2", carrierId: "carrier-2", priceCents: 19_000, carrier: { rating: 5 } },
  ];

  beforeEach(() => {
    Object.assign(listingsDal, { getById: vi.fn().mockResolvedValue(listing()) });
    Object.assign(offersDal, {
      listByListing: vi.fn().mockResolvedValue(rows),
      getLiveByCarrierAndListing: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue(rows[0]),
      getAggregate: vi
        .fn()
        .mockResolvedValue({ offersCount: 2, lowestPriceCents: 15_000 }),
    });
  });

  it("shows the shipper every bid", async () => {
    const result = await offersService.getOffersForViewer("job-1", "shipper-1");

    expect(result.scope).toBe("full");
    expect(result.offers).toHaveLength(2);
  });

  it("shows staff every bid", async () => {
    const result = await offersService.getOffersForViewer("job-1", "operator-9", {
      isStaff: true,
    });

    expect(result.scope).toBe("full");
  });

  it("shows a bidding carrier only its own offer", async () => {
    Object.assign(offersDal, {
      getLiveByCarrierAndListing: vi.fn().mockResolvedValue(rows[0]),
    });

    const result = await offersService.getOffersForViewer("job-1", "carrier-1");

    expect(result.scope).toBe("own");
    expect(result.offers).toHaveLength(1);
  });

  it("shows everyone else aggregates only, never the bids", async () => {
    const result = await offersService.getOffersForViewer("job-1", null);

    expect(result.scope).toBe("aggregate");
    expect(result).not.toHaveProperty("offers");
    expect(result).toMatchObject({ offersCount: 2, lowestPriceCents: 15_000 });
  });

  it("sorts by rating in memory, since it lives on the joined carrier", async () => {
    const result = await offersService.getOffersForViewer("job-1", "shipper-1", {
      sort: "rating_desc",
    });

    expect(result.offers?.map((o) => o.id)).toEqual(["o2", "o1"]);
  });
});

// ========================================
// Take it now — transport self-accept, escalated jobs only
// docs/specs/take_job_spec.md
// ========================================

describe("offersService.takeJob", () => {
  // Every take meant to succeed runs on an escalated job: a direct request is
  // never taken (spec §1), and the fixture carries no origin of its own.
  const escalated = (over: Record<string, unknown> = {}) =>
    listing({ origin: "expedion", ...over });

  beforeEach(() => {
    Object.assign(offersDal, {
      ...offersDal,
      markSelfAccepted: vi.fn(async (id) => ({ id, selfAccepted: true })),
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        listingId: "job-1",
        carrierId: "carrier-1",
        status: "pending",
        priceCents: 20_000,
      }),
      getByIdForUpdate: vi.fn().mockResolvedValue({
        id: "offer-1",
        listingId: "job-1",
        carrierId: "carrier-1",
        status: "pending",
        priceCents: 20_000,
      }),
      updateStatus: vi.fn(async (id, status) => ({ id, status })),
      setPendingStatusForListing: vi.fn().mockResolvedValue([]),
    });
    Object.assign(listingsDal, {
      ...listingsDal,
      getById: vi.fn().mockResolvedValue(escalated()),
      getByIdForUpdate: vi.fn().mockResolvedValue(escalated()),
      createShipment: vi.fn(async (row) => row),
      update: vi.fn(async (id, data) => ({ id, ...data })),
      getShipmentByOfferId: vi.fn().mockResolvedValue(null),
    });
    // Nobody here holds an operating role, so a take that succeeds went
    // through the self-award branch. `clearAllMocks` keeps implementations,
    // and the accept tests above leave this resolving `true`: without the
    // reset, a broken self-award would pass here as an operator's award.
    vi.mocked(userHasRole).mockResolvedValue(false);
    vi.mocked(paymentsService.chargeForShipment).mockResolvedValue({
      payment: { id: "pay-1", status: "authorised" },
    } as never);
  });

  it("takes the job at the posted budget, not at a price the caller names", async () => {
    // The whole difference between this and a bid is that there is no
    // negotiation, so the amount must come off the listing.
    await offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" });

    const created = vi.mocked(offersDal.create).mock.calls[0][0];
    expect(created.priceCents).toBe(20_000);
  });

  it("marks the offer as self-accepted so an operator can tell it apart", async () => {
    await offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" });

    // The id is minted inside submitOffer, so the assertion follows the row
    // that was actually created rather than a fixture id.
    const created = vi.mocked(offersDal.create).mock.calls[0][0];
    expect(offersDal.markSelfAccepted).toHaveBeenCalledWith(created.id);
  });

  it("hands the taker their own offer and the shipment's id, never the rivals' bids", async () => {
    // offers_engine_spec.md §6: a carrier sees only their own bid. The award
    // rejects every rival, and that list stays inside the service.
    Object.assign(offersDal, {
      setPendingStatusForListing: vi.fn().mockResolvedValue([RIVAL]),
    });
    vi.mocked(paymentsService.chargeForShipment).mockResolvedValue({
      id: "pay-1",
      source: "expedion",
      commissionCents: 20_000,
    } as never);

    const result = await offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" });

    expect(Object.keys(result).sort()).toEqual(["alreadyAccepted", "offer", "shipment"]);
    expect(result.offer).toMatchObject({ status: "accepted", selfAccepted: true });
    expect(result.shipment).toEqual({ id: expect.any(String) });
    expect(JSON.stringify(result)).not.toMatch(
      /rival-carrier|rival-van|06 11 22 33 44|commissionCents|rue de Rivoli/
    );
  });

  it("awards an escalated job to the driver who took it, charging nobody", async () => {
    await offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" });

    const created = vi.mocked(offersDal.create).mock.calls[0][0];
    expect(listingsDal.update).toHaveBeenCalledWith(
      "job-1",
      { status: "awarded", acceptedOfferId: created.id },
      expect.anything()
    );
    // The self-award branch: nobody's role was asked about.
    expect(userHasRole).not.toHaveBeenCalled();
    // The client paid in Expedion, so the award records that payment rather
    // than taking one (payment_at_booking_spec.md §2.1).
    expect(paymentsService.chargeForShipment).toHaveBeenCalledWith(
      expect.objectContaining({ source: "expedion" })
    );
  });

  // A direct request is awarded by its requester, who pays in the accept
  // dialog (spec §1). Refused before `submitOffer`, so nothing is left behind:
  // no bid, no self-taken mark, no charge.
  it("refuses a direct request before any bid exists", async () => {
    vi.mocked(listingsDal).getById = vi
      .fn()
      .mockResolvedValue(listing({ origin: "direct" }));
    const submit = vi.spyOn(offersService, "submitOffer");

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("TAKE_NOT_AVAILABLE");
    expect(submit).not.toHaveBeenCalled();
    expect(offersDal.create).not.toHaveBeenCalled();
    expect(offersDal.markSelfAccepted).not.toHaveBeenCalled();
    expect(paymentsService.chargeForShipment).not.toHaveBeenCalled();
    submit.mockRestore();
  });

  // `!== "expedion"`, not `=== "direct"` (spec §2): an origin nobody
  // anticipated is refused rather than let through.
  it("fails closed on an origin it does not know", async () => {
    vi.mocked(listingsDal).getById = vi
      .fn()
      .mockResolvedValue(listing({ origin: "partner" }));

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("TAKE_NOT_AVAILABLE");
  });

  it("refuses an in-house driver, who is given work and never takes it", async () => {
    Object.assign(carriersDal, {
      getByUserId: vi.fn().mockResolvedValue({ id: "c-1", kind: "private", status: "approved" }),
    });
    const submit = vi.spyOn(offersService, "submitOffer");

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("IN_HOUSE_DIRECT_ASSIGN_ONLY");
    expect(submit).not.toHaveBeenCalled();
    expect(offersDal.create).not.toHaveBeenCalled();
    submit.mockRestore();
  });

  it("refuses a job that is no longer open, which is the two-drivers race", async () => {
    vi.mocked(listingsDal).getById = vi
      .fn()
      .mockResolvedValue(escalated({ status: "awarded" }));

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("LISTING_NOT_OPEN");
  });

  // The listing's own state is asked first (spec §2), so a closed direct job
  // reads as closed rather than as a lane it never had.
  it("reports a closed direct job as closed, not as untakeable", async () => {
    vi.mocked(listingsDal).getById = vi
      .fn()
      .mockResolvedValue(listing({ origin: "direct", status: "awarded" }));

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("LISTING_NOT_OPEN");
  });

  it("refuses a carrier who is not approved", async () => {
    vi.mocked(carriersDal).getByUserId = vi
      .fn()
      .mockResolvedValue({ id: "carrier-co-1", status: "submitted" });

    const code = await codeFrom(() =>
      offersService.takeJob("carrier-1", "job-1", { vehicleId: "veh-1" })
    );

    expect(code).toBe("CARRIER_NOT_APPROVED");
  });
});

// ========================================
// Self-award is opt-in, never ambient
// ========================================

describe("offersService.acceptOffer self-award gate", () => {
  it("refuses a carrier accepting their own offer without the flag", async () => {
    // The permission rule is shared with the operator award queue, so widening
    // it in place would let anyone with an offer award themselves from there.
    Object.assign(offersDal, {
      ...offersDal,
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        listingId: "job-1",
        carrierId: "carrier-1",
        status: "pending",
      }),
    });
    vi.mocked(listingsDal).getById = vi.fn().mockResolvedValue(listing());
    vi.mocked(userHasRole).mockResolvedValue(false);

    const code = await codeFrom(() =>
      offersService.acceptOffer("carrier-1", "offer-1")
    );

    expect(code).toBe("FORBIDDEN_NOT_SHIPPER");
  });

  it("refuses the flag when the offer belongs to somebody else", async () => {
    Object.assign(offersDal, {
      ...offersDal,
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        listingId: "job-1",
        carrierId: "someone-else",
        status: "pending",
      }),
    });
    vi.mocked(listingsDal).getById = vi.fn().mockResolvedValue(listing());
    vi.mocked(userHasRole).mockResolvedValue(false);

    const code = await codeFrom(() =>
      offersService.acceptOffer("carrier-1", "offer-1", { selfAward: true })
    );

    expect(code).toBe("FORBIDDEN_NOT_SHIPPER");
  });

  // Honoured on an escalated job only (take_job_spec.md §3). `takeJob` never
  // sends the flag for a direct one; this is the line behind that, so a flag
  // that gets here anyway meets the requester's own gate.
  it("refuses the flag on a direct job, even on the carrier's own offer", async () => {
    Object.assign(offersDal, {
      ...offersDal,
      getById: vi.fn().mockResolvedValue({
        id: "offer-1",
        listingId: "job-1",
        carrierId: "carrier-1",
        status: "pending",
      }),
    });
    vi.mocked(listingsDal).getById = vi
      .fn()
      .mockResolvedValue(listing({ origin: "direct" }));
    vi.mocked(userHasRole).mockResolvedValue(false);

    const code = await codeFrom(() =>
      offersService.acceptOffer("carrier-1", "offer-1", { selfAward: true })
    );

    expect(code).toBe("FORBIDDEN_NOT_SHIPPER");
  });
});

// ========================================
// Time slots — docs/specs/offer_time_slots_spec.md
// ========================================

describe("proposed time slots", () => {
  const flexible = () => {
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing({ isFlexible: true })),
    });
  };

  it("stores the earliest slot as the offer's schedule", async () => {
    flexible();

    const offer = await offersService.submitOffer(
      "carrier-1",
      "job-1",
      offerInput({
        // Deliberately out of order: the row must carry the earliest, because
        // `pickup_asc` sorts the board and the award queue by this column.
        slots: [
          { day: "2026-09-02", slot: "morning" },
          { day: "2026-08-25", slot: "evening" },
        ],
        deliveryLeadDays: 1,
        tzOffset: 0,
      })
    );

    expect(offer.estimatedPickup.toISOString()).toBe("2026-08-25T18:00:00.000Z");
    expect(offer.estimatedDelivery.toISOString()).toBe("2026-08-26T22:00:00.000Z");
    expect(offer.deliveryLeadDays).toBe(1);
  });

  it("writes one row per proposed slot, earliest first", async () => {
    flexible();

    await offersService.submitOffer(
      "carrier-1",
      "job-1",
      offerInput({
        slots: [
          { day: "2026-09-02", slot: "morning" },
          { day: "2026-08-25", slot: "evening" },
        ],
        tzOffset: 0,
      })
    );

    const [rows] = vi.mocked(offersDal.createSlots).mock.calls[0];
    expect(rows.map((row) => `${row.day} ${row.slot}`)).toEqual([
      "2026-08-25 evening",
      "2026-09-02 morning",
    ]);
    expect(rows.every((row) => row.offerId)).toBe(true);
  });

  // Taking a job as posted is not a proposal, so there is nothing to book and
  // the job keeps its own window (spec §3.4).
  it("writes no slot rows when nothing is proposed", async () => {
    const offer = await offersService.submitOffer("carrier-1", "job-1", {
      vehicleId: "veh-1",
      priceCents: 18_000,
      slots: [],
      deliveryLeadDays: 0,
      tzOffset: 0,
    });

    expect(offersDal.createSlots).toHaveBeenCalledWith([], expect.anything());

    const job = await vi.mocked(listingsDal.getById).mock.results[0].value;
    // Named explicitly rather than read off the fixture: the fixture carried no
    // dropoffFrom until this assertion needed one, so the comparison was
    // undefined against undefined and passed on nothing.
    expect(job.dropoffFrom).toBeInstanceOf(Date);
    expect(offer.estimatedPickup).toEqual(job.pickupFrom);
    expect(offer.estimatedDelivery).toEqual(job.dropoffFrom);
  });
});

describe("booking a slot on award", () => {
  // Relative, not fixed dates: booking a slot that has already passed is now
  // refused at accept time (`SLOT_IN_PAST`), so a fixture pinned to a calendar
  // date silently starts testing the refusal instead of the booking.
  const slotA = {
    id: "slot-a",
    startsAt: soon(24 * HOUR),
    endsAt: soon(30 * HOUR),
    deliveryAt: soon(40 * HOUR),
  };
  const slotB = {
    id: "slot-b",
    startsAt: soon(72 * HOUR),
    endsAt: soon(78 * HOUR),
    deliveryAt: soon(88 * HOUR),
  };

  const proposing = {
    id: "offer-1",
    listingId: "job-1",
    carrierId: "carrier-1",
    priceCents: 18_000,
    estimatedPickup: slotA.startsAt,
    estimatedDelivery: slotA.deliveryAt,
    slots: [slotA, slotB],
    status: "pending",
  };

  beforeEach(() => {
    Object.assign(offersDal, {
      getById: vi.fn().mockResolvedValue({ ...proposing }),
      getByIdForUpdate: vi.fn().mockResolvedValue({ ...proposing }),
      updateSchedule: vi.fn(async (id, schedule) => ({ ...proposing, ...schedule })),
      updateStatus: vi.fn(async (id, status) => ({ id, status })),
      setPendingStatusForListing: vi.fn().mockResolvedValue([]),
    });
    Object.assign(listingsDal, {
      getById: vi.fn().mockResolvedValue(listing()),
      getByIdForUpdate: vi.fn().mockResolvedValue(listing()),
      update: vi.fn(),
      createShipment: vi.fn(async (row) => row),
      getShipmentByOfferId: vi.fn().mockResolvedValue({ id: "ship-existing" }),
    });
    vi.mocked(paymentsService.chargeForShipment).mockResolvedValue({
      payment: { id: "pay-1" },
    } as never);
  });

  it("schedules the shipment from the slot the acceptor named", async () => {
    const { shipment } = await offersService.acceptOffer("shipper-1", "offer-1", {
      slotId: "slot-b",
    });

    expect(shipment!.scheduledPickup).toEqual(slotB.startsAt);
    expect(shipment!.scheduledDelivery).toEqual(slotB.deliveryAt);
  });

  // Writing it back onto the offer is what makes the booked slot the answer
  // for the offer card, the carrier's list and the Expedion write-back too.
  it("rewrites the offer's own schedule to the booked slot", async () => {
    await offersService.acceptOffer("shipper-1", "offer-1", { slotId: "slot-b" });

    expect(offersDal.updateSchedule).toHaveBeenCalledWith(
      "offer-1",
      { estimatedPickup: slotB.startsAt, estimatedDelivery: slotB.deliveryAt },
      expect.anything()
    );
  });

  it("takes the earliest slot when none is named, touching nothing", async () => {
    const { shipment } = await offersService.acceptOffer("shipper-1", "offer-1");

    expect(offersDal.updateSchedule).not.toHaveBeenCalled();
    expect(shipment!.scheduledPickup).toEqual(slotA.startsAt);
  });

  // client_feedback_2026_10_spec.md §4: a flexible request now takes offers
  // for weeks, so an accept that names no slot (the chat bubble) can come
  // after the offer's earliest slot has passed.
  it("books the earliest slot still ahead when none is named", async () => {
    const stale = { ...slotA, id: "slot-stale", startsAt: soon(-2 * HOUR), endsAt: soon(-1 * HOUR) };
    const offer = {
      ...proposing,
      estimatedPickup: stale.startsAt,
      estimatedDelivery: stale.deliveryAt,
      slots: [stale, slotB],
    };
    vi.mocked(offersDal.getById).mockResolvedValue(offer as never);
    vi.mocked(offersDal.getByIdForUpdate).mockResolvedValue(offer as never);

    const { shipment } = await offersService.acceptOffer("shipper-1", "offer-1");

    expect(shipment!.scheduledPickup).toEqual(slotB.startsAt);
    expect(offersDal.updateSchedule).toHaveBeenCalledWith(
      "offer-1",
      { estimatedPickup: slotB.startsAt, estimatedDelivery: slotB.deliveryAt },
      expect.anything()
    );
  });

  // 2.101.0 B5: a slot is bookable until it ends, as it is offerable until it
  // ends. « Cet après-midi » offered at 13:00 used to be un-acceptable.
  it("books a slot already under way from now, never from its past start", async () => {
    const under = { ...slotA, id: "slot-under", startsAt: soon(-1 * HOUR), endsAt: soon(2 * HOUR) };
    const offer = {
      ...proposing,
      estimatedPickup: under.startsAt,
      estimatedDelivery: under.deliveryAt,
      slots: [under],
    };
    vi.mocked(offersDal.getById).mockResolvedValue(offer as never);
    vi.mocked(offersDal.getByIdForUpdate).mockResolvedValue(offer as never);
    const before = Date.now();

    const { shipment } = await offersService.acceptOffer("shipper-1", "offer-1", {
      slotId: "slot-under",
    });

    const pickup = (shipment!.scheduledPickup as Date).getTime();
    expect(pickup).toBeGreaterThanOrEqual(before);
    expect(pickup).toBeLessThan(under.endsAt.getTime());
    expect(shipment!.scheduledDelivery).toEqual(under.deliveryAt);
  });

  it("refuses an offer with no slot left ahead before any card is charged", async () => {
    const stale = { ...slotA, id: "slot-stale", startsAt: soon(-2 * HOUR), endsAt: soon(-1 * HOUR) };
    vi.mocked(offersDal.getById).mockResolvedValue({
      ...proposing,
      estimatedPickup: stale.startsAt,
      slots: [stale],
    } as never);

    expect(await codeFrom(() => offersService.acceptOffer("shipper-1", "offer-1"))).toBe(
      "SLOT_IN_PAST"
    );
    expect(paymentsService.chargeForShipment).not.toHaveBeenCalled();
  });

  it("refuses a slot belonging to another offer", async () => {
    expect(
      await codeFrom(() =>
        offersService.acceptOffer("shipper-1", "offer-1", { slotId: "slot-z" })
      )
    ).toBe("SLOT_NOT_ON_OFFER");
  });

  it("refuses a slot that has already passed", async () => {
    // A withdrawal restores rejected bids on a listing whose window may have
    // slid forward, so a slot on the award queue can be behind us. Booking it
    // would write a past `scheduled_pickup` and report a past pickup date to
    // the client. `SLOT_IN_PAST` was a submit-time rule only.
    const stale = { ...slotA, id: "slot-stale", startsAt: soon(-2 * HOUR), endsAt: soon(-1 * HOUR) };
    vi.mocked(offersDal.getById).mockResolvedValue({
      ...proposing,
      slots: [stale, slotB],
    } as never);

    expect(
      await codeFrom(() =>
        offersService.acceptOffer("shipper-1", "offer-1", {
          slotId: "slot-stale",
        })
      )
    ).toBe("SLOT_IN_PAST");
  });
});

// ========================================
// Putting an awarded job back on the board
// ========================================
//
// `revokeAward` moved to `shipment-cancellation.service.ts` — an operator
// taking an award back and a transporter walking away are the same act, and
// having two re-board paths is how one of them ends up forgetting a step. What
// stays here is the mechanic both of them call.
//
// The step that mattered most was missing entirely: `findExpired` selects
// `{status:'open', expires_at < now}` every fifteen minutes, and `expires_at`
// is `pickup_from − 6 h`, so it is already past by award time. A job handed
// back to `open` untouched was invisible, unbiddable, and expired — with every
// bid just restored — inside a quarter of an hour.

describe("offersService.reopenForRebid", () => {
  const capturedUpdate = () =>
    vi.mocked(listingsDal.update).mock.calls[0][1] as Record<string, unknown>;

  beforeEach(() => {
    Object.assign(offersDal, {
      updateStatus: vi.fn(async (id, status) => ({ id, status })),
      incrementListingOffersCount: vi.fn(),
    });
    Object.assign(listingsDal, {
      getByIdForUpdate: vi.fn().mockResolvedValue(listing()),
      update: vi.fn(),
    });
  });

  it("puts the job back on the board with a live bidding window", async () => {
    await offersService.reopenForRebid("job-1", "offer-1", ["offer-2"], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    const patch = capturedUpdate();
    expect(patch.status).toBe("open");
    expect(patch.acceptedOfferId).toBeNull();
    expect(patch.expiresAt as Date).toBeInstanceOf(Date);
    expect((patch.expiresAt as Date).getTime()).toBeGreaterThan(Date.now());
    expect(patch.reopenedAt).toBeInstanceOf(Date);
  });

  it("takes the same lock the accept transaction takes", async () => {
    // `commitAward`'s in-lock re-checks are the whole concurrency guarantee. A
    // re-board that skips the lock can interleave with an accept in flight.
    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    expect(listingsDal.getByIdForUpdate).toHaveBeenCalledWith(
      "job-1",
      expect.anything()
    );
  });

  it("withdraws the winner and restores the bids it had knocked out", async () => {
    await offersService.reopenForRebid("job-1", "offer-1", ["offer-2", "offer-3"], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    expect(offersDal.updateStatus).toHaveBeenCalledWith(
      "offer-1",
      "withdrawn",
      expect.anything()
    );
    expect(offersDal.updateStatus).toHaveBeenCalledWith(
      "offer-2",
      "pending",
      expect.anything()
    );
    expect(offersDal.updateStatus).toHaveBeenCalledWith(
      "offer-3",
      "pending",
      expect.anything()
    );
  });

  it("slides the whole window forward when the pickup date has passed", async () => {
    // A job whose collection date is behind us cannot be re-sold at any price,
    // and the durations are preserved so the client's window keeps its shape.
    const pickupFrom = soon(-48 * HOUR);
    const pickupUntil = soon(-46 * HOUR);
    vi.mocked(listingsDal.getByIdForUpdate).mockResolvedValue(
      listing({
        pickupFrom,
        pickupUntil,
        dropoffFrom: soon(-24 * HOUR),
        dropoffUntil: soon(-22 * HOUR),
      }) as never
    );

    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    const patch = capturedUpdate();
    const from = patch.pickupFrom as Date;
    const until = patch.pickupUntil as Date;
    expect(from.getTime()).toBeGreaterThan(Date.now());
    expect(until.getTime() - from.getTime()).toBe(
      pickupUntil.getTime() - pickupFrom.getTime()
    );
    expect((patch.expiresAt as Date).getTime()).toBeGreaterThan(Date.now());
  });

  it("refuses to re-board into a window too short to bid in", async () => {
    // `expiresAtFor` happily returns an expiry five minutes out — at posting
    // time that is the poster's own choice. Here it means the 15-minute sweep
    // expires the job and every bid just restored before anybody could use
    // either, which is the outcome this function exists to prevent. The
    // commonest withdrawal there is: a driver dropping a job the morning it
    // collects.
    vi.mocked(listingsDal.getByIdForUpdate).mockResolvedValue(
      listing({
        pickupFrom: soon(6 * HOUR + 5 * 60 * 1000),
        pickupUntil: soon(8 * HOUR),
        dropoffFrom: soon(20 * HOUR),
        dropoffUntil: soon(22 * HOUR),
      }) as never
    );

    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    const patch = capturedUpdate();
    // Slid rather than published with a five-minute window.
    expect((patch.pickupFrom as Date).getTime()).toBeGreaterThan(
      Date.now() + 6 * HOUR
    );
    expect((patch.expiresAt as Date).getTime() - Date.now()).toBeGreaterThan(
      30 * 60 * 1000
    );
  });

  it("takes the withdrawn winner out of the listing's bid count", async () => {
    // `offers_count` is the only signal the award queue has that there is
    // anything to decide, and `withdrawOffer` decrements on this exact status
    // change. Skipping it advertises a bid that is not there, permanently.
    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    expect(offersDal.incrementListingOffersCount).toHaveBeenCalledWith(
      "job-1",
      -1,
      expect.anything()
    );
  });

  it("compensating a declined card leaves the winner biddable", async () => {
    // Nobody walked away — a card was refused — so the same carrier is still
    // the best bid on the job, and the listing is not marked as having gone
    // round once.
    await offersService.compensateFailedAward("job-1", "offer-1", []);

    expect(offersDal.updateStatus).toHaveBeenCalledWith(
      "offer-1",
      "pending",
      expect.anything()
    );
    expect(capturedUpdate().reopenedAt).toBeUndefined();
    expect(offersDal.incrementListingOffersCount).not.toHaveBeenCalled();
  });

  // client_feedback_2026_10_spec.md §4: a flexible direct request withdrawn
  // half way through its window keeps its dates and runs to the window's end.
  it("keeps a started flexible window's dates and runs it to its end", async () => {
    const pickupFrom = soon(-5 * 24 * HOUR);
    const pickupUntil = soon(10 * 24 * HOUR);
    vi.mocked(listingsDal.getByIdForUpdate).mockResolvedValue(
      listing({
        origin: "direct",
        isFlexible: true,
        pickupFrom,
        pickupUntil,
        dropoffFrom: soon(-4 * 24 * HOUR),
        dropoffUntil: soon(12 * 24 * HOUR),
      }) as never
    );

    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    const patch = capturedUpdate();
    expect(patch.pickupFrom).toEqual(pickupFrom);
    expect(patch.pickupUntil).toEqual(pickupUntil);
    expect(patch.expiresAt).toEqual(new Date(pickupUntil.getTime() - 6 * HOUR));
  });

  it("slides an escalated flexible job as before", async () => {
    const pickupFrom = soon(-5 * 24 * HOUR);
    vi.mocked(listingsDal.getByIdForUpdate).mockResolvedValue(
      listing({
        origin: "expedion",
        isFlexible: true,
        pickupFrom,
        pickupUntil: soon(10 * 24 * HOUR),
      }) as never
    );

    await offersService.reopenForRebid("job-1", "offer-1", [], {
      winnerStatus: "withdrawn",
      markReopened: true,
    });

    expect((capturedUpdate().pickupFrom as Date).getTime()).toBeGreaterThan(Date.now());
  });

  it("compensating a declined card does not move the client's dates", async () => {
    // Nobody withdrew, nothing was announced and no marker is stamped, so
    // sliding the pickup window here would move a real-world plan on the
    // strength of a payment failure — the one state `reopened_at` exists to
    // make impossible.
    vi.mocked(listingsDal.getByIdForUpdate).mockResolvedValue(
      listing({
        pickupFrom: soon(30 * 60 * 1000),
        pickupUntil: soon(2 * HOUR),
        dropoffFrom: soon(20 * HOUR),
        dropoffUntil: soon(22 * HOUR),
      }) as never
    );

    await offersService.compensateFailedAward("job-1", "offer-1", []);

    const patch = capturedUpdate();
    expect(patch.pickupFrom).toBeUndefined();
    expect(patch.dropoffFrom).toBeUndefined();
    expect(patch.reopenedAt).toBeUndefined();
  });
});
