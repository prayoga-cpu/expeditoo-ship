import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VolumeCalculator } from "../VolumeCalculator";

describe("VolumeCalculator", () => {
  it("adds up what is typed, and sends it to the request form", () => {
    render(<VolumeCalculator />);
    expect(screen.getByRole("status")).toHaveTextContent("Ajoutez vos objets");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter : Armoire 2 portes, montée" }));
    expect(screen.getByRole("status")).toHaveTextContent("1,5 m³");
    expect(screen.getByRole("link", { name: "Recevoir des offres" }).getAttribute("href")).toContain("type=moving&title=");
    fireEvent.change(screen.getByRole("textbox", { name: /Carton standard/ }), { target: { value: "20" } });
    expect(screen.getByRole("status")).toHaveTextContent("3 m³");
  });

  it("fills from an example and clears", () => {
    render(<VolumeCalculator />);
    fireEvent.click(screen.getByRole("button", { name: "Studio" }));
    expect(screen.getByRole("status")).toHaveTextContent("7 m³");
    fireEvent.click(screen.getByRole("button", { name: "Tout effacer" }));
    expect(screen.getByRole("status")).toHaveTextContent("Ajoutez vos objets");
  });
});
