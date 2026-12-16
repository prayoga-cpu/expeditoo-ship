import { describe, expect, it } from "vitest";

import { createCarrierRouteSchema, updateCarrierRouteSchema } from "../carrier-routes.dto";

/** V15 and V19 (client_feedback_2026_12_13_spec.md): type, tail lift, drivers, volume. */
const end = (city: string, lat: number, lng: number) => ({ city, postalCode: "33000", lat, lng });

const base = {
  kind: "recurring" as const,
  origin: end("Bordeaux", 44.84, -0.58),
  destination: end("Paris", 48.86, 2.35),
  daysOfWeek: [3],
};

describe("a trip's vehicle fields", () => {
  it("defaults to no type, no tail lift, one driver and no volume", () => {
    const parsed = createCarrierRouteSchema.parse(base);
    expect(parsed.vehicleType).toBeUndefined();
    expect(parsed.tailLift).toBe(false);
    expect(parsed.driverCount).toBe(1);
    expect(parsed.maxVolumeM3).toBeUndefined();
  });

  it("accepts each type of the list and refuses one outside it", () => {
    for (const vehicleType of ["little_car", "berline", "break", "small_van", "van", "truck"]) {
      expect(createCarrierRouteSchema.parse({ ...base, vehicleType }).vehicleType).toBe(vehicleType);
    }
    expect(() => createCarrierRouteSchema.parse({ ...base, vehicleType: "tank" })).toThrow();
  });

  it("keeps the driver count between 1 and 10, whole", () => {
    expect(createCarrierRouteSchema.parse({ ...base, driverCount: 2 }).driverCount).toBe(2);
    for (const driverCount of [0, 11, 1.5]) {
      expect(() => createCarrierRouteSchema.parse({ ...base, driverCount })).toThrow();
    }
  });

  it("takes an optional arrival day, 0 to 14 days after leaving (V13)", () => {
    expect(createCarrierRouteSchema.parse(base).arrivalOffsetDays).toBeUndefined();
    expect(createCarrierRouteSchema.parse({ ...base, arrivalOffsetDays: 0 }).arrivalOffsetDays).toBe(0);
    expect(createCarrierRouteSchema.parse({ ...base, arrivalOffsetDays: 2 }).arrivalOffsetDays).toBe(2);
    for (const arrivalOffsetDays of [-1, 15, 1.5]) {
      expect(() => createCarrierRouteSchema.parse({ ...base, arrivalOffsetDays })).toThrow();
    }
  });

  it("keeps the volume above zero and within 120 m³", () => {
    expect(createCarrierRouteSchema.parse({ ...base, maxVolumeM3: 12.5 }).maxVolumeM3).toBe(12.5);
    for (const maxVolumeM3 of [0, -1, 121]) {
      expect(() => createCarrierRouteSchema.parse({ ...base, maxVolumeM3 })).toThrow();
    }
  });

  it("lets a patch clear the type and the volume with null", () => {
    const patch = updateCarrierRouteSchema.parse({ vehicleType: null, maxVolumeM3: null });
    expect(patch.vehicleType).toBeNull();
    expect(patch.maxVolumeM3).toBeNull();
  });
});
