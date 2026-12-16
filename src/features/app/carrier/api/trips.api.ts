import type { TripVehicleType } from "@/lib/trip-vehicle";
import type { SizePresetId } from "@/lib/cargo-size";
import { api, toQuery } from "@/lib/fetcher";

/**
 * Client API for the carrier's trips and the money their completed runs
 * produced (docs/specs/carrier_trips_spec.md,
 * docs/specs/billing_documents_spec.md).
 */

export type CarrierRouteKind = "recurring" | "occasional";

export interface CarrierRouteEndpointInput {
  /** Optional: a trip is declared by town and postcode. */
  address?: string;
  city: string;
  postalCode: string;
  /** Sent when the map gave a pin; otherwise the server looks one up. */
  lat?: number;
  lng?: number;
}

export interface CarrierRouteDate {
  id: string;
  date: string;
}

export interface CarrierRouteVehicle {
  id: string;
  type: string;
  plateNumber: string;
  maxWeightKg: number;
}

/** A stop between the two ends: the town as picked, and its pin. */
export interface CarrierRouteWaypoint {
  label: string;
  lat: number;
  lng: number;
}

export interface CarrierRoute {
  id: string;
  label: string | null;
  kind: CarrierRouteKind;
  originAddress: string;
  originCity: string;
  originPostalCode: string;
  originCountry: string;
  originLat: number;
  originLng: number;
  destinationAddress: string;
  destinationCity: string;
  destinationPostalCode: string;
  destinationCountry: string;
  destinationLat: number;
  destinationLng: number;
  /** Stops in driving order. Absent on a row read before 2.126.0. */
  waypoints?: CarrierRouteWaypoint[];
  radiusKm: number;
  daysOfWeek: number[];
  validFrom: string | null;
  validUntil: string | null;
  vehicleId: string | null;
  vehicle: CarrierRouteVehicle | null;
  capacityKg: number | null;
  /** « Jusqu'à M » — a `/create` size preset (T15). Absent before 2.114.0. */
  capacitySize?: SizePresetId | null;
  /** What the trip is driven in (V15, 0061). Absent before 2.128.0. */
  vehicleType?: TripVehicleType | null;
  tailLift?: boolean;
  /** Private to the carrier (V19). */
  driverCount?: number;
  maxVolumeM3?: number | null;
  /** Days from leaving to arriving (V13); null says nothing. */
  arrivalOffsetDays?: number | null;
  notifyOnMatch: boolean;
  isActive: boolean;
  /** Whether requesters whose job runs along this trajet may see and contact you. */
  isDiscoverable: boolean;
  dates: CarrierRouteDate[];
  createdAt: string;
}

export interface CarrierRouteInput {
  label?: string;
  kind: CarrierRouteKind;
  origin: CarrierRouteEndpointInput;
  originCountry: string;
  destination: CarrierRouteEndpointInput;
  destinationCountry: string;
  waypoints: CarrierRouteWaypoint[];
  radiusKm: number;
  daysOfWeek?: number[];
  /** ISO strings; the server coerces them to dates. */
  dates?: string[];
  vehicleId?: string | null;
  capacityKg?: number | null;
  capacitySize?: SizePresetId | null;
  vehicleType?: TripVehicleType | null;
  tailLift: boolean;
  driverCount: number;
  maxVolumeM3?: number | null;
  arrivalOffsetDays?: number | null;
  notifyOnMatch: boolean;
  isActive: boolean;
  isDiscoverable: boolean;
}

export interface EarningsItem {
  shipmentId: string;
  listingId: string;
  listingTitle: string | null;
  reference: string;
  deliveredAt: string | null;
  pickupCity: string;
  dropoffCity: string;
  priceCents: number;
  grossCents: number;
  commissionCents: number;
  netCents: number;
  capturedAt: string | null;
  paymentStatus: string | null;
  payoutStatus: string | null;
  paidAt: string | null;
}

export interface EarningsSummary {
  deliveries: number;
  grossCents: number;
  commissionCents: number;
  netCents: number;
  paidCents: number;
  pendingCents: number;
}

export interface EarningsResponse {
  items: EarningsItem[];
  summary: EarningsSummary;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** True while the platform retains the whole amount — see the spec §2. */
  commissionRetainsAll: boolean;
}

export interface EarningsFilters {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const tripsApi = {
  listRoutes: () =>
    api.get<{ items: CarrierRoute[]; total: number }>("/api/carrier/routes"),

  createRoute: (input: CarrierRouteInput) =>
    api.post<CarrierRoute>("/api/carrier/routes", input),

  updateRoute: (id: string, input: Partial<CarrierRouteInput>) =>
    api.patch<CarrierRoute>(`/api/carrier/routes/${id}`, input),

  deleteRoute: (id: string) =>
    api.delete<{ id: string }>(`/api/carrier/routes/${id}`),

  earnings: (filters: EarningsFilters = {}) =>
    api.get<EarningsResponse>(`/api/carrier/earnings${toQuery(filters)}`),
};

/** The statement is a file download, so it is a URL rather than a fetch. */
export function earningsStatementUrl(period: { from?: string; to?: string }) {
  return `/api/carrier/earnings/statement${toQuery(period)}`;
}
