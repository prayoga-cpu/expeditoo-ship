/**
 * What a trip is driven in, as the client listed it (V15, 13 December):
 * « little - sedan - station wagon - car - little van - van - truck », with the
 * tail lift as its own switch rather than a type of its own.
 *
 * One list, read by the migration's CHECK, the DTO and both form and card —
 * never restated (gotcha 8). The ids are stable; the labels live in the
 * catalogues under `carrier.trips.vehicleTypes.*`.
 */
export const TRIP_VEHICLE_TYPES = [
  "little_car",
  "berline",
  "break",
  "small_van",
  "van",
  "truck",
] as const;

export type TripVehicleType = (typeof TRIP_VEHICLE_TYPES)[number];

/** How many people drive one trip: a pair on a long run is common, a convoy is not. */
export const MAX_TRIP_DRIVERS = 10;

/** How long after leaving a trip may say it arrives, in days (V13): two weeks covers a tour abroad. */
export const MAX_TRIP_ARRIVAL_DAYS = 14;

/** Largest load a trip may declare, in m³ (a 20 m³ truck is the biggest the board names). */
export const MAX_TRIP_VOLUME_M3 = 120;
