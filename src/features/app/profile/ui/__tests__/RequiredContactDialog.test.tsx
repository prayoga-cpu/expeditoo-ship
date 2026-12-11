import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

/**
 * required_contact_spec.md §4 — the dialog that holds the app until a phone
 * and an address are given.
 */

const signOut = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/auth-client", () => ({ signOut }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/ui/phone-input", () => ({
  PhoneInput: ({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) => (
    <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

import { RequiredContactDialog } from "../RequiredContactDialog";

let status: unknown;
let failRead = false;
const sent: unknown[] = [];
const fetchSpy = vi.fn(async (_url: string, init?: { method?: string; body?: unknown }) => {
  if (failRead) {
    return new Response(JSON.stringify({ success: false, error: { code: "X", message: "x" } }), { status: 500 });
  }
  if (init?.method === "PUT") {
    sent.push(JSON.parse(String(init.body)));
    status = { complete: true, missing: { phone: false, address: false } };
  }
  return new Response(JSON.stringify({ success: true, data: status }));
});

beforeEach(() => {
  failRead = false;
  sent.length = 0;
  status = { complete: false, missing: { phone: true, address: true } };
  fetchSpy.mockClear();
  signOut.mockClear();
  vi.stubGlobal("fetch", fetchSpy);
  const stubs: Record<string, () => unknown> = {
    hasPointerCapture: () => false,
    setPointerCapture: () => undefined,
    releasePointerCapture: () => undefined,
    scrollIntoView: () => undefined,
  };
  for (const [name, value] of Object.entries(stubs)) {
    Object.defineProperty(Element.prototype, name, { configurable: true, value });
  }
});
afterEach(() => vi.unstubAllGlobals());

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="fr" messages={fr}>
        <RequiredContactDialog />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("RequiredContactDialog", () => {
  it("asks for the phone and the address, with no way to close it", async () => {
    mount();
    expect(await screen.findByText("Complétez vos coordonnées")).toBeTruthy();
    expect(screen.getByLabelText("Téléphone")).toBeTruthy();
    expect(screen.getByLabelText("Adresse (numéro et rue)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /close|fermer/i })).toBeNull();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.getByText("Complétez vos coordonnées")).toBeTruthy();
  });

  it("asks only for what is missing", async () => {
    status = { complete: false, missing: { phone: true, address: false } };
    mount();
    expect(await screen.findByLabelText("Téléphone")).toBeTruthy();
    expect(screen.queryByLabelText("Ville")).toBeNull();
  });

  it("shows nothing for a complete account", async () => {
    status = { complete: true, missing: { phone: false, address: false } };
    mount();
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(screen.queryByText("Complétez vos coordonnées")).toBeNull();
  });

  it("shows nothing when the question cannot be answered", async () => {
    failRead = true;
    mount();
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(screen.queryByText("Complétez vos coordonnées")).toBeNull();
  });

  it("refuses an empty answer on the spot and sends nothing", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Enregistrer et continuer" }));
    expect(screen.getByText("Indiquez un numéro de téléphone valide.")).toBeTruthy();
    expect(screen.getByText("Indiquez le numéro et la rue.")).toBeTruthy();
    expect(sent).toHaveLength(0);
  });

  it("saves, defaults the country, and lets the person through", async () => {
    mount();
    await screen.findByText("Complétez vos coordonnées");
    type("Téléphone", "+33612345678");
    type("Adresse (numéro et rue)", "12 rue des Lilas");
    type("Code postal", "69003");
    type("Ville", "Lyon");
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer et continuer" }));

    await waitFor(() => expect(screen.queryByText("Complétez vos coordonnées")).toBeNull());
    expect(sent).toEqual([
      {
        phone: "+33612345678",
        address: { street: "12 rue des Lilas", zip: "69003", city: "Lyon", country: "France" },
      },
    ]);
  });

  it("offers signing out as the way out", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Se déconnecter" }));
    expect(signOut).toHaveBeenCalled();
  });
});
