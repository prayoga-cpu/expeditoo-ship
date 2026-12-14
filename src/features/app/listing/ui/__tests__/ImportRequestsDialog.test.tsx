import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

// jsdom lacks what Radix's dialog reaches for.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

const api = vi.hoisted(() => ({ analyse: vi.fn(), confirm: vi.fn() }));
vi.mock("../../api/listing-import.api", () => ({ listingImportApi: api }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ImportRequestsDialog } from "../ImportRequestsDialog";

const analysis = {
  rows: [
    { line: 2, title: "Canapé", from: "Lyon", to: "Bordeaux", problem: null },
    { line: 3, title: "Table", from: "Lille", to: "Nantes", problem: "poids manquant ou illisible" },
  ],
  valid: 1,
  invalid: 1,
  ignoredColumns: ["Notes internes"],
  csv: "titre;poids_kg\r\n",
  usedModel: false,
};

function open() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
        <ImportRequestsDialog />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole("button", { name: "Importer" }));
}

const pick = () => {
  const file = new File(["a;b\n1;2"], "demandes.csv", { type: "text/csv" });
  Object.defineProperty(file, "text", { value: async () => "a;b\n1;2" });
  fireEvent.change(screen.getByLabelText("Choisir un fichier CSV"), { target: { files: [file] } });
};

beforeEach(() => {
  vi.clearAllMocks();
  api.analyse.mockResolvedValue(analysis);
  api.confirm.mockResolvedValue({ created: 1, skipped: [], draftIds: ["d1"] });
});

describe("ImportRequestsDialog", () => {
  it("shows the rows to fix and the ignored columns after reading", async () => {
    open();
    pick();
    expect(await screen.findByText(/1 ligne prête/)).toBeTruthy();
    expect(screen.getByText(/poids manquant ou illisible/)).toBeTruthy();
    expect(screen.getByText(/Colonnes ignorées : Notes internes/)).toBeTruthy();
    expect(api.analyse).toHaveBeenCalledWith("a;b\n1;2");
  });

  it("creates nothing until « Créer » is pressed, then says drafts were made", async () => {
    open();
    pick();
    await screen.findByText(/1 ligne prête/);
    expect(api.confirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Créer 1 brouillon" }));
    await waitFor(() => expect(api.confirm).toHaveBeenCalledWith(analysis.csv));
    expect(await screen.findByText(/1 brouillon créé/)).toBeTruthy();
  });

  it("disables creation when no row is ready", async () => {
    api.analyse.mockResolvedValue({ ...analysis, valid: 0, invalid: 2 });
    open();
    pick();
    const button = await screen.findByRole("button", { name: "Créer les brouillons" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});
