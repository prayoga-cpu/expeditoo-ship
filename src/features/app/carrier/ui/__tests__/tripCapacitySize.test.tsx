import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";

import fr from "../../../../../../messages/fr.json";
import { blankForm, CapacitySizeField, toInput } from "../TripRouteFormDialog";
import type { SizePresetId } from "@/lib/cargo-size";

/**
 * T15 of the December sheet: « page mes trajets : capacité disponible du
 * véhicule : indiquer les tailles plus que le poids ».
 */

const place = { address: "", city: "Lyon", postalCode: "69002", lat: null, lng: null };

function Host({ onValue }: { onValue: (v: SizePresetId | "") => void }) {
  const [value, setValue] = useState<SizePresetId | "">("");
  return (
    <NextIntlClientProvider locale="fr" messages={fr}>
      <CapacitySizeField
        value={value}
        onChange={(next) => {
          setValue(next);
          onValue(next);
        }}
      />
    </NextIntlClientProvider>
  );
}

describe("the trip's free space as a size (T15)", () => {
  it("offers the six sizes of /create, and says what the chosen one holds", () => {
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    expect(screen.getAllByRole("radio").map((r) => r.textContent)).toEqual([
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "XXL",
    ]);
    expect(screen.getByText(fr.carrier.trips.form.capacitySizeHint)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "M" }));
    expect(onValue).toHaveBeenLastCalledWith("m");
    expect(screen.getByText(/Jusqu'à 80 × 60 × 50 cm/)).toBeInTheDocument();
  });

  it("clears the size when the chosen one is pressed again", () => {
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    fireEvent.click(screen.getByRole("radio", { name: "L" }));
    fireEvent.click(screen.getByRole("radio", { name: "L" }));
    expect(onValue).toHaveBeenLastCalledWith("");
  });

  it("sends the size, and reads « 45,5 » kg as 45.5", () => {
    const input = toInput({
      ...blankForm(),
      origin: place,
      destination: place,
      daysOfWeek: [2],
      capacitySize: "l",
      capacityKg: "45,5",
    });

    expect(input.capacitySize).toBe("l");
    expect(input.capacityKg).toBe(45.5);
  });

  // client_answers_2026_12_13_spec.md §3
  it("sends the picked stops in order and drops a row left empty", () => {
    const input = toInput({
      ...blankForm(),
      origin: place,
      destination: place,
      waypoints: [{ label: "Limoges", lat: 45.83, lng: 1.26 }, null, { label: "Orléans", lat: 47.9, lng: 1.9 }],
    });

    expect(input.waypoints).toEqual([
      { label: "Limoges", lat: 45.83, lng: 1.26 },
      { label: "Orléans", lat: 47.9, lng: 1.9 },
    ]);
  });

  it("sends null for a size or a weight left empty", () => {
    const input = toInput({ ...blankForm(), origin: place, destination: place });

    expect(input.capacitySize).toBeNull();
    expect(input.capacityKg).toBeNull();
  });

  // V15 and V19 (client_feedback_2026_12_13_spec.md)
  it("sends the vehicle type, the tail lift, the drivers and the volume as typed", () => {
    const input = toInput({
      ...blankForm(),
      origin: place,
      destination: place,
      vehicleType: "small_van",
      tailLift: true,
      driverCount: "2",
      maxVolumeM3: "12,5",
    });

    expect(input.vehicleType).toBe("small_van");
    expect(input.tailLift).toBe(true);
    expect(input.driverCount).toBe(2);
    expect(input.maxVolumeM3).toBe(12.5);
  });

  it("falls back to one driver, no type and no volume when left blank", () => {
    const input = toInput({ ...blankForm(), origin: place, destination: place, driverCount: "" });

    expect(input.vehicleType).toBeNull();
    expect(input.tailLift).toBe(false);
    expect(input.driverCount).toBe(1);
    expect(input.maxVolumeM3).toBeNull();
  });

  it("keeps the driver count within the 10 the server accepts", () => {
    const input = toInput({ ...blankForm(), origin: place, destination: place, driverCount: "40" });
    expect(input.driverCount).toBe(10);
  });
});
