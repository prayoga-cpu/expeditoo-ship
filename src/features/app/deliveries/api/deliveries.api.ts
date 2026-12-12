import { api, toQuery } from "@/lib/fetcher";
import type {
  CancellationCategory,
  CancellationSide,
} from "@/lib/cancellation-policy";

/**
 * Client API for the shipper-side tracking surface.
 *
 * Mirrors what the shipments REST layer actually returns: the shipment row
 * with its party relations (shipment.service.ts + shipments.dal.ts). When the
 * viewer is the driver the service strips `priceCents` and `offer`
 * (docs/specs/roles_spec.md §3), which is why both are optional here.
 */

export type ShipmentStatus =
  | "PENDING"
  | "ASSIGNED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

/** A user attached to the shipment (shipper, carrier or driver). */
export interface ShipmentParty {
  id: string;
  name: string;
  image: string | null;
}

/** The job the shipment executes. */
export interface ShipmentListing {
  id: string;
  /** « Réf. 100042 » — listing_reference_spec.md. */
  reference: number;
  title: string;
  status: string;
  /**
   * The towns of the two ends. The shipment itself holds only each street
   * line, which may be empty, so a card reads its route from here
   * (route_towns_and_blank_streets_spec.md). Optional: a projection from
   * before 2.83.2 omits them, and `@/lib/route-label` falls back to the street.
   */
  pickupCity?: string;
  pickupPostalCode?: string;
  dropoffCity?: string;
  dropoffPostalCode?: string;
}

/** The accepted offer's terms. Absent when the viewer is the driver. */
export interface ShipmentOffer {
  id: string;
  priceCents: number;
  estimatedPickup: string;
  estimatedDelivery: string;
}

/**
 * The client's half of the timeline. Present on every shipment payload, so a
 * surface never needs a second call to know whether the client signed off.
 * The two identity columns are stripped for a driver viewer.
 */
export interface ShipmentConfirmationSummary {
  id: string;
  milestone: "PICKED_UP" | "DELIVERED";
  /** `app` is this screen's own button; the other two arrive from elsewhere. */
  channel: "expedion_app" | "link" | "app";
  /** `operator` when staff answered on the client's behalf. */
  confirmedByRole: "client" | "operator";
  createdAt: string;
}

export interface ShipmentEvent {
  id: string;
  status: ShipmentStatus;
  previousStatus: ShipmentStatus | null;
  actorRole: string;
  note: string | null;
  createdAt: string;
}

export interface Shipment {
  id: string;
  listingId: string;
  offerId: string;
  shipperId: string;
  carrierId: string;
  driverId: string | null;
  status: ShipmentStatus;
  pickupLat: number;
  pickupLng: number;
  pickupAddress: string;
  /** What the requester wrote for the person on site: access, and who to ask for. */
  pickupNote?: string | null;
  pickupContactName?: string | null;
  pickupContactPhone?: string | null;
  dropoffLat: number;
  dropoffLng: number;
  dropoffAddress: string;
  dropoffNote?: string | null;
  dropoffContactName?: string | null;
  dropoffContactPhone?: string | null;
  /** Stripped by the service when the viewer is the driver. */
  priceCents?: number;
  scheduledPickup: string | null;
  scheduledDelivery: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancelledBySide: CancellationSide | null;
  cancellationCategory: CancellationCategory | null;
  listing: ShipmentListing | null;
  offer?: ShipmentOffer | null;
  confirmations: ShipmentConfirmationSummary[];
  shipper: ShipmentParty;
  carrier: ShipmentParty;
  driver: ShipmentParty | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentWithEvents extends Shipment {
  events: ShipmentEvent[];
}

/** Envelope of GET /api/shipments, as built by shipmentService.getUserShipments. */
export interface ShipmentsPage {
  items: Shipment[];
  total: number;
  page: number;
  limit: number;
}

/** The two moments the client is asked to sign for. */
export type ConfirmableMilestone = "PICKED_UP" | "DELIVERED";

/**
 * What a confirmation write answers with — the service's projection, never the
 * row: the audit columns stay server-side.
 *
 * `alreadyConfirmed` is not an error. The unique index absorbs a second tap
 * and hands back the first answer, so a client who confirmed from the SMS and
 * then again here is told it is done rather than shown a failure.
 */
export interface ConfirmMilestoneResult {
  confirmation: ShipmentConfirmationSummary;
  alreadyConfirmed: boolean;
}

export interface ListShipmentsParams {
  /** Comma-separated status list, e.g. "PENDING,ASSIGNED". */
  status?: string;
  page?: number;
  limit?: number;
}

/** The other party's phone, or why it is not shown (phones_spec.md §3). */
export type ShipmentContact =
  | { available: true; counterpart: "carrier" | "requester"; name: string; phone: string }
  | { available: false; reason: "not_paid" | "cancelled" | "not_applicable" | "not_on_file" };

/** One run on the calendar (delivery_calendar_spec.md §2). */
export interface CalendarRun {
  id: string;
  status: ShipmentStatus;
  role: "shipper" | "carrier" | "driver";
  reference: number | null;
  title: string | null;
  pickupTown: string | null;
  dropoffTown: string | null;
  /** When it is, or was, collected; null if no date is set. */
  pickupAt: string | null;
  deliveryAt: string | null;
}

export const deliveriesApi = {
  /** The caller's pickups and deliveries between two instants. */
  calendar: (from: Date, to: Date) =>
    api.get<CalendarRun[]>(
      `/api/shipments/calendar${toQuery({ from: from.toISOString(), to: to.toISOString() })}`
    ),

  contact: (id: string) => api.get<ShipmentContact>(`/api/shipments/${id}/contact`),

  list: (params: ListShipmentsParams = {}) =>
    api.get<ShipmentsPage>(`/api/shipments${toQuery(params)}`),

  getById: (id: string) => api.get<ShipmentWithEvents>(`/api/shipments/${id}`),

  /** Which run, which job, and whether this call is the one that stopped it. */
  cancel: (
    id: string,
    body: { category: CancellationCategory; reason?: string }
  ) =>
    api.post<{ shipment: { id: string }; listingId: string; alreadyCancelled: boolean }>(
      `/api/shipments/${id}/cancel`,
      body
    ),

  /**
   * The client's attestation, from the app rather than from the link they were
   * texted. Records that a milestone happened and nothing else.
   */
  confirm: (id: string, body: { milestone: ConfirmableMilestone; note?: string }) =>
    api.post<ConfirmMilestoneResult>(`/api/shipments/${id}/confirm`, body),
};
