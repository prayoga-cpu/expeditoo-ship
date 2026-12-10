import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/dal/shipment-contact.dal", () => ({ shipmentContactDal: {} }));

import { shipmentContactService } from "../shipment-contact.service";
import { shipmentContactDal } from "@/server/dal/shipment-contact.dal";

/** phones_spec.md §3 — the other party's phone, once awarded and paid. */

const context = (over: Record<string, unknown> = {}) => ({
  shipperId: "requester-1",
  carrierId: "carrier-1",
  driverId: "driver-1",
  status: "ASSIGNED",
  origin: "direct",
  paid: true,
  ...over,
});

const REQUESTER = { userId: "requester-1" };
const CARRIER = { userId: "carrier-1" };
const DRIVER = { userId: "driver-1" };

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(shipmentContactDal, {
    context: vi.fn().mockResolvedValue(context()),
    carrierPhone: vi.fn().mockResolvedValue({ name: "Trans Lyon", phone: "+33611111111" }),
    requesterPhone: vi.fn().mockResolvedValue({ name: "Marie Curie", phone: "+33622222222" }),
  });
});

const codeFrom = async (run: () => Promise<unknown>) => {
  try {
    await run();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return undefined;
};

describe("shipmentContactService.forViewer", () => {
  it("gives the requester the carrier's phone", async () => {
    expect(await shipmentContactService.forViewer("s1", REQUESTER)).toEqual({
      available: true,
      counterpart: "carrier",
      name: "Trans Lyon",
      phone: "+33611111111",
    });
    expect(shipmentContactDal.requesterPhone).not.toHaveBeenCalled();
  });

  it.each([
    ["the carrier", CARRIER],
    ["the driver doing the run", DRIVER],
  ])("gives %s the requester's phone, and nothing of the relative", async (_who, viewer) => {
    const view = await shipmentContactService.forViewer("s1", viewer);

    expect(view).toEqual({
      available: true,
      counterpart: "requester",
      name: "Marie Curie",
      phone: "+33622222222",
    });
    expect(Object.keys(view).sort()).toEqual(["available", "counterpart", "name", "phone"]);
  });

  it("shows nothing before the payment is taken, and reads no phone", async () => {
    vi.mocked(shipmentContactDal.context).mockResolvedValue(context({ paid: false }) as never);

    expect(await shipmentContactService.forViewer("s1", REQUESTER)).toEqual({
      available: false,
      reason: "not_paid",
    });
    expect(shipmentContactDal.carrierPhone).not.toHaveBeenCalled();
  });

  it("shows nothing once the run is cancelled", async () => {
    vi.mocked(shipmentContactDal.context).mockResolvedValue(
      context({ status: "CANCELLED" }) as never
    );

    expect(await shipmentContactService.forViewer("s1", CARRIER)).toEqual({
      available: false,
      reason: "cancelled",
    });
    expect(shipmentContactDal.requesterPhone).not.toHaveBeenCalled();
  });

  it("has no requester to call on an escalated job", async () => {
    vi.mocked(shipmentContactDal.context).mockResolvedValue(
      context({ origin: "expedion" }) as never
    );

    expect(await shipmentContactService.forViewer("s1", CARRIER)).toEqual({
      available: false,
      reason: "not_applicable",
    });
    expect(shipmentContactDal.requesterPhone).not.toHaveBeenCalled();
  });

  it("says so when no number is on file", async () => {
    vi.mocked(shipmentContactDal.requesterPhone).mockResolvedValue({
      name: "Marie Curie",
      phone: null,
    });

    expect(await shipmentContactService.forViewer("s1", CARRIER)).toEqual({
      available: false,
      reason: "not_on_file",
    });
  });

  it("refuses a stranger, and staff, who have their own screens", async () => {
    expect(await codeFrom(() => shipmentContactService.forViewer("s1", { userId: "x" }))).toBe(
      "FORBIDDEN"
    );
    expect(
      await codeFrom(() =>
        shipmentContactService.forViewer("s1", { userId: "ops", isOperator: true })
      )
    ).toBe("FORBIDDEN");
    expect(shipmentContactDal.carrierPhone).not.toHaveBeenCalled();
  });

  it("answers 404 for a run that does not exist", async () => {
    vi.mocked(shipmentContactDal.context).mockResolvedValue(undefined as never);
    expect(await codeFrom(() => shipmentContactService.forViewer("nope", REQUESTER))).toBe(
      "SHIPMENT_NOT_FOUND"
    );
  });
});
