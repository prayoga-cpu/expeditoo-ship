import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";

import fr from "../../../../messages/fr.json";
import { LocationPickerField, type LocationPickerValue } from "../location-picker-field";

vi.mock("react-map-gl/maplibre", () => ({
  default: () => null,
  Marker: () => null,
  NavigationControl: () => null,
}));
vi.mock("maplibre-gl", () => ({ default: {} }));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "light" }) }));
vi.mock("@/components/ui/lottie-loader", () => ({ LottieLoader: () => null }));

const geocoding = vi.hoisted(() => ({
  searchAddress: vi.fn(),
  resolveMapLink: vi.fn(),
  reverseGeocode: vi.fn(),
}));
vi.mock("@/lib/geocoding", () => geocoding);

/**
 * T17 of the December sheet (« Mes trajets »): « supprimer le champ adresse et
 * rétablir le lien entre ville et code postal plus carte ». A trip is town to
 * town; typing one of the two fills the other and drops the pin.
 */
const EMPTY: LocationPickerValue = { address: "", city: "", postalCode: "", lat: null, lng: null };
const L = fr.common.locationPicker;

function Host({
  townOnly = true,
  initial = EMPTY,
  onValue,
}: {
  townOnly?: boolean;
  initial?: LocationPickerValue;
  onValue: (v: LocationPickerValue) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <NextIntlClientProvider locale="fr" messages={fr}>
      <LocationPickerField
        id="trip-origin"
        townOnly={townOnly}
        value={value}
        onChange={(next) => {
          setValue(next);
          onValue(next);
        }}
      />
    </NextIntlClientProvider>
  );
}

const hit = (over: Record<string, unknown>) => ({
  id: "1",
  place_name: "Lyon",
  center: [4.83, 45.76] as [number, number],
  countryCode: "FR",
  street: "",
  city: "",
  postalCode: "",
  ...over,
});

describe("LocationPickerField, town only (T17)", () => {
  beforeEach(() => {
    geocoding.searchAddress.mockReset();
    geocoding.reverseGeocode.mockReset();
  });

  it("has no street box", () => {
    render(<Host onValue={() => {}} />);
    expect(screen.queryByLabelText(L.address)).toBeNull();
    expect(screen.getByLabelText(L.postalCode)).toBeInTheDocument();
    expect(screen.getByLabelText(L.city)).toBeInTheDocument();
  });

  it("keeps the street box everywhere else", () => {
    render(<Host townOnly={false} onValue={() => {}} />);
    expect(screen.getByLabelText(L.address)).toBeInTheDocument();
  });

  it("fills the town and the pin from a postcode", async () => {
    geocoding.searchAddress.mockResolvedValue([hit({ postalCode: "69002" })]);
    geocoding.reverseGeocode.mockResolvedValue({ street: "", city: "Lyon", postalCode: "69002" });
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    const postal = screen.getByLabelText(L.postalCode);
    fireEvent.change(postal, { target: { value: "69002" } });
    fireEvent.blur(postal);

    await waitFor(() =>
      expect(onValue).toHaveBeenLastCalledWith(
        expect.objectContaining({ postalCode: "69002", city: "Lyon", lat: 45.76, lng: 4.83 })
      )
    );
    expect(geocoding.searchAddress).toHaveBeenCalledWith("69002", "fr", 1);
  });

  it("fills the postcode from a town", async () => {
    geocoding.searchAddress.mockResolvedValue([hit({ city: "Lyon" })]);
    geocoding.reverseGeocode.mockResolvedValue({ street: "", city: "Lyon", postalCode: "69001" });
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    const city = screen.getByLabelText(L.city);
    fireEvent.change(city, { target: { value: "Lyon" } });
    fireEvent.blur(city);

    await waitFor(() =>
      expect(onValue).toHaveBeenLastCalledWith(
        expect.objectContaining({ city: "Lyon", postalCode: "69001", lat: 45.76 })
      )
    );
  });

  it("never overwrites a town the person typed", async () => {
    geocoding.searchAddress.mockResolvedValue([hit({ postalCode: "69002" })]);
    geocoding.reverseGeocode.mockResolvedValue({ street: "", city: "Lyon", postalCode: "69002" });
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    fireEvent.change(screen.getByLabelText(L.city), { target: { value: "Villeurbanne" } });
    const postal = screen.getByLabelText(L.postalCode);
    fireEvent.change(postal, { target: { value: "69002" } });
    fireEvent.blur(postal);

    await new Promise((r) => setTimeout(r, 0));
    expect(geocoding.searchAddress).not.toHaveBeenCalled();
    expect(onValue).toHaveBeenLastCalledWith(expect.objectContaining({ city: "Villeurbanne" }));
  });

  it("replaces a town it filled itself when the postcode changes", async () => {
    geocoding.searchAddress.mockResolvedValueOnce([hit({})]).mockResolvedValueOnce([hit({})]);
    geocoding.reverseGeocode
      .mockResolvedValueOnce({ street: "", city: "Lyon", postalCode: "69002" })
      .mockResolvedValueOnce({ street: "", city: "Caen", postalCode: "14000" });
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    const postal = screen.getByLabelText(L.postalCode);
    fireEvent.change(postal, { target: { value: "69002" } });
    fireEvent.blur(postal);
    await waitFor(() => expect(onValue).toHaveBeenLastCalledWith(expect.objectContaining({ city: "Lyon" })));

    fireEvent.change(postal, { target: { value: "14000" } });
    fireEvent.blur(postal);
    await waitFor(() => expect(onValue).toHaveBeenLastCalledWith(expect.objectContaining({ city: "Caen" })));
  });

  it("does nothing without townOnly", async () => {
    const onValue = vi.fn();
    render(<Host townOnly={false} onValue={onValue} />);
    const postal = screen.getByLabelText(L.postalCode);
    fireEvent.change(postal, { target: { value: "69002" } });
    fireEvent.blur(postal);
    await new Promise((r) => setTimeout(r, 0));
    expect(geocoding.searchAddress).not.toHaveBeenCalled();
  });
});
