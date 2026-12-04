import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import type { Address } from "../../api/addresses.api";

/**
 * 2.111.0 review R1-5. On a phone the address book is edge-to-edge rows
 * (RowList); the default address keeps its colour as a bar, through
 * `data-accent`. Which address gets it is the card's decision, pinned here.
 */
const book = vi.hoisted(() => ({ addresses: [] as unknown[] }));
vi.mock("../../api", () => ({
  fetchAddresses: vi.fn(async () => book.addresses),
  deleteAddress: vi.fn(),
  setDefaultAddress: vi.fn(),
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
// The loader's lazy WASM player never resolves on a CI runner, and a suspended
// root commits nothing: the sibling profile tests stub it the same way.
vi.mock("@/components/ui/page-loader", () => ({ PageLoader: () => null }));

import { AddressManagement } from "../AddressManagement";

const address = (id: string, over: Partial<Address> = {}): Address => ({
  id,
  label: id,
  street: `${id} rue de la Paix`,
  city: "Paris",
  zip: "75002",
  country: "France",
  isDefault: false,
  usedFor: "pickup",
  ...over,
});

describe("AddressManagement — data-accent", () => {
  it("marks the default address's row and no other", async () => {
    book.addresses = [address("Bureau", { isDefault: true }), address("Entrepôt")];
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <NextIntlClientProvider locale="fr" messages={fr}>
          <AddressManagement />
        </NextIntlClientProvider>
      </QueryClientProvider>
    );

    const row = async (street: string) =>
      (await screen.findByText(street)).closest("[data-slot=card]");

    expect(await row("Bureau rue de la Paix")).toHaveAttribute("data-accent", "true");
    expect(await row("Entrepôt rue de la Paix")).not.toHaveAttribute("data-accent");
  });
});
