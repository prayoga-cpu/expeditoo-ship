import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { dayKey } from "../../calendar";

/** delivery_calendar_spec.md §3 — « Calendrier » on « Suivi ». */

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { DeliveriesCalendar } from "../DeliveriesCalendar";

const today = new Date();
const at = (hour: number) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate(), hour, 0).toISOString();

let rows: unknown[];
let fail = false;
const urls: string[] = [];
const fetchSpy = vi.fn(async (url: string) => {
  urls.push(url);
  if (fail) {
    return new Response(JSON.stringify({ success: false, error: { code: "X", message: "x" } }), { status: 500 });
  }
  return new Response(JSON.stringify({ success: true, data: rows }));
});

beforeEach(() => {
  fail = false;
  urls.length = 0;
  rows = [
    {
      id: "s1",
      status: "ASSIGNED",
      role: "shipper",
      reference: 100042,
      title: "Canapé trois places",
      pickupTown: "Lyon",
      dropoffTown: "Paris",
      pickupAt: at(9),
      deliveryAt: at(18),
    },
  ];
  vi.stubGlobal("fetch", fetchSpy);
});
afterEach(() => vi.unstubAllGlobals());

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="fr" messages={fr}>
        <DeliveriesCalendar />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("DeliveriesCalendar", () => {
  it("asks for the month's whole weeks and lists today's appointments", async () => {
    mount();
    const items = await screen.findAllByTestId("calendar-appointment");

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Enlèvement · 09:00");
    expect(items[1]).toHaveTextContent("Livraison · 18:00");
    expect(items[0]).toHaveTextContent("Lyon → Paris");
    expect(items[0]).toHaveTextContent("Réf. 100042");
    expect(items[0].getAttribute("href")).toBe("/deliveries/s1");
    expect(urls[0]).toMatch(/\/api\/shipments\/calendar\?from=.+&to=.+/);
  });

  it("shows a whole number of weeks and marks the chosen day", async () => {
    mount();
    await screen.findAllByTestId("calendar-appointment");
    const cells = document.querySelectorAll("button[data-day]");

    expect(cells.length % 7).toBe(0);
    const chosen = document.querySelector(`button[data-day="${dayKey(today)}"]`);
    expect(chosen?.getAttribute("aria-pressed")).toBe("true");
  });

  it("says a day is free, with a way on", async () => {
    rows = [];
    mount();
    expect(await screen.findByText("Aucun enlèvement ni livraison prévu ce jour.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Demander un transport" })).toBeTruthy();
  });

  it("reads another month when asked, and comes back", async () => {
    mount();
    await screen.findAllByTestId("calendar-appointment");
    fireEvent.click(screen.getByRole("button", { name: "Mois suivant" }));
    await waitFor(() => expect(urls.length).toBe(2));
    expect(urls[1]).not.toBe(urls[0]);

    fireEvent.click(screen.getByRole("button", { name: "Aujourd'hui" }));
    expect(await screen.findAllByTestId("calendar-appointment")).toHaveLength(2);
  });

  it("offers a retry when the month cannot be read", async () => {
    fail = true;
    mount();
    expect(await screen.findByText("Le calendrier n'a pas pu être chargé")).toBeTruthy();
    expect(within(document.body).getAllByRole("button").length).toBeGreaterThan(0);
  });
});
