import { shipmentContactDal } from "@/server/dal/shipment-contact.dal";
import { partyFor, shipmentErr, type Viewer } from "@/server/services/shipment-access";

/**
 * The other party's phone, once the job is awarded **and paid**
 * (phones_spec.md §3, decision of 2026-12-10 on U8).
 *
 * Its own read, not a field on the shipment view: every shipment projection
 * stays a name and a face (`DRIVER_PARTY_FIELDS`), and a phone leaves the
 * server through this one door, which asks the two questions each time.
 */

export type ContactUnavailable = "not_paid" | "cancelled" | "not_applicable" | "not_on_file";

export type ShipmentContactView =
  | { available: true; counterpart: "carrier" | "requester"; name: string; phone: string }
  | { available: false; reason: ContactUnavailable };

const unavailable = (reason: ContactUnavailable): ShipmentContactView => ({
  available: false,
  reason,
});

export const shipmentContactService = {
  async forViewer(shipmentId: string, viewer: Viewer): Promise<ShipmentContactView> {
    const context = await shipmentContactDal.context(shipmentId);
    if (!context) throw shipmentErr("SHIPMENT_NOT_FOUND", 404);

    // Staff read phones on the admin screens, with their own audit of who
    // they are; this door is for the two sides of the run.
    const party = partyFor(context, viewer);
    if (party !== "shipper" && party !== "carrier" && party !== "driver") {
      throw shipmentErr("FORBIDDEN", 403);
    }

    if (context.status === "CANCELLED") return unavailable("cancelled");
    if (!context.paid) return unavailable("not_paid");

    if (party === "shipper") {
      const carrier = await shipmentContactDal.carrierPhone(context.carrierId);
      return carrier?.phone
        ? { available: true, counterpart: "carrier", name: carrier.name, phone: carrier.phone }
        : unavailable("not_on_file");
    }

    // An escalated job's requester is the Expedion system account: the people
    // to call are the on-site contacts the run already carries.
    if (context.origin !== "direct") return unavailable("not_applicable");
    const requester = await shipmentContactDal.requesterPhone(context.shipperId);
    return requester?.phone
      ? { available: true, counterpart: "requester", name: requester.name, phone: requester.phone }
      : unavailable("not_on_file");
  },
};
