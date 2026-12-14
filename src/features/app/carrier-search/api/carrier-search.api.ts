import { api, toQuery } from "@/lib/fetcher";
import type { TripVehicleType } from "@/lib/trip-vehicle";
import type { CarrierMatchList } from "@/features/app/listing/api/carriers.api";

/**
 * « Who drives from A to B? » (V21, docs/specs/carrier_search_spec.md). The
 * answer is the nine fields a job's own tab shows: no address, no coordinate,
 * no user id. Contact travels by `matchId`, which the server re-validates by
 * re-running the search, so this client cannot walk a directory.
 */
export interface CarrierSearchQuery {
  from: string;
  to: string;
  /** `YYYY-MM-DD`; empty means the next thirty days. */
  date?: string;
  /** Only trips driven in this type of vehicle (V15). */
  vehicleType?: TripVehicleType;
  /** Only vehicles with a tail lift (V15); sent as « 1 ». */
  tailLift?: "1";
}

export const carrierSearchApi = {
  search: (query: CarrierSearchQuery) =>
    api.get<CarrierMatchList>(`/api/carriers/search${toQuery({ ...query })}`),

  contact: (query: CarrierSearchQuery, matchId: string) =>
    api.post<{ conversationId: string }>("/api/carriers/search/contact", {
      ...query,
      matchId,
    }),
};
