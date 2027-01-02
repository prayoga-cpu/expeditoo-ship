import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MAX_LINES as INVENTORY_LINES } from "@/content/moving-inventory";
import { LIMITS, MAX_LINES } from "@/content/loading-metres";
import { InventoryTool } from "../InventoryTool";
import { LabelMaker } from "../LabelMaker";
import { PalletCalculator } from "../PalletCalculator";
import { ToolLimits } from "../ToolLimits";
import { VolumetricCalculator } from "../VolumetricCalculator";

describe("PalletCalculator", () => {
  it("adds up pallets and stops at its limit", () => {
    render(<PalletCalculator />);
    expect(screen.getByRole("status")).toHaveTextContent("0,4 mètre plancher");
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "5" } });
    expect(screen.getByRole("status")).toHaveTextContent("2 mètres plancher");
    for (let i = 1; i < MAX_LINES; i++) fireEvent.click(screen.getByRole("button", { name: "Ajouter un autre format" }));
    expect(screen.queryByRole("button", { name: "Ajouter un autre format" })).toBeNull();
    expect(screen.getByText(/s'arrête à 6 formats/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer la ligne 6" }));
    expect(screen.getByRole("button", { name: "Ajouter un autre format" })).toBeInTheDocument();
  });
});

describe("InventoryTool", () => {
  it("adds a typed object, then removes it", () => {
    render(<InventoryTool />);
    fireEvent.change(screen.getByLabelText("Objet"), { target: { value: "Piano" } });
    fireEvent.change(screen.getByLabelText(/Valeur/), { target: { value: "900" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(screen.getByRole("status")).toHaveTextContent(/1 objet · 900/);
    fireEvent.click(screen.getByRole("button", { name: "Supprimer : Piano" }));
    expect(screen.getByRole("status")).toHaveTextContent("Ajoutez vos objets");
  });

  it("stops at its limit and points to the free file", () => {
    render(<InventoryTool />);
    for (let i = 0; i < INVENTORY_LINES + 2; i++) fireEvent.click(screen.getByRole("button", { name: "+ Canapé" }));
    expect(screen.getByRole("status")).toHaveTextContent(`${INVENTORY_LINES} objets`);
    expect(screen.getByRole("alert")).toHaveTextContent("fichier Excel gratuit");
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeDisabled();
  });
});

describe("VolumetricCalculator", () => {
  it("counts the higher weight and follows the rule chosen", () => {
    render(<VolumetricCalculator />);
    expect(screen.getByRole("status")).toHaveTextContent("Poids compté : 19,2 kg");
    fireEvent.change(screen.getByLabelText("Poids réel (kg)"), { target: { value: "25" } });
    expect(screen.getByRole("status")).toHaveTextContent("Poids compté : 25 kg");
    fireEvent.change(screen.getByLabelText("Règle de calcul"), { target: { value: "road" } });
    expect(screen.getByRole("status")).toHaveTextContent("Poids compté : 32 kg");
  });
});

describe("LabelMaker", () => {
  it("counts labels and pages, and says where it stops", () => {
    render(<LabelMaker />);
    expect(screen.getByRole("status")).toHaveTextContent("14 étiquettes sur 2 pages A4");
    fireEvent.change(screen.getByLabelText("Salon : cartons"), { target: { value: "45" } });
    expect(screen.getByRole("alert")).toHaveTextContent("48 premières étiquettes sur 55");
  });
});

describe("ToolLimits", () => {
  it("names each limit and leads to a request", () => {
    render(<ToolLimits rows={LIMITS} href="/create" />);
    for (const row of LIMITS) expect(screen.getByText(row.stops)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Recevoir des offres" })).toHaveAttribute("href", "/create");
  });
});
