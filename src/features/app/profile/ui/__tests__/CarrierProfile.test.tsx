import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { ApiError } from "@/lib/fetcher";

/**
 * U9 of the December review sheet: « consulter les avis transporteur ». The
 * page opened from an offer shows a carrier's reviews under « Jean D. », and
 * nothing for an account that is not a carrier.
 */

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/fetcher", async (original) => ({
  ...(await original<typeof import("@/lib/fetcher")>()),
  api: { get },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));

const reviewsProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));
vi.mock("../Reviews", () => ({
  Reviews: (props: Record<string, unknown>) => {
    reviewsProps.current = props;
    return <div data-testid="reviews">{props.heading as React.ReactNode}</div>;
  },
}));

import { CarrierProfile } from "../CarrierProfile";

// The empty and error states animate on view; jsdom has no observer.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const card = (roles: string[]) => ({
  id: "u1",
  name: "Jean-Marc Dupont",
  image: null,
  createdAt: "2026-03-01T00:00:00.000Z",
  roles,
  isVerified: true,
});

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })}>
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
        <CarrierProfile carrierId="u1" />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("CarrierProfile (U9)", () => {
  beforeEach(() => {
    get.mockReset();
    reviewsProps.current = null;
  });

  it("titles the carrier's reviews with their short name", async () => {
    get.mockResolvedValue(card(["shipper", "carrier"]));
    renderPage();

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Jean-Marc D.");
    expect(screen.queryByText(/Dupont/)).toBeNull();
    expect(screen.getByText(/Transporteur · Membre depuis mars 2026/)).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/users/u1");
    expect(reviewsProps.current).toMatchObject({ userId: "u1", shortAuthors: true });
  });

  it("shows no reviews for an account that is not a carrier", async () => {
    get.mockResolvedValue(card(["shipper"]));
    renderPage();

    expect(await screen.findByText(fr.profile.public.notFound)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: fr.profile.public.goBack })).toBeInTheDocument();
    expect(screen.queryByTestId("reviews")).toBeNull();
  });

  it("says not found, with a way back, for an account that does not exist", async () => {
    get.mockRejectedValue(new ApiError("NOT_FOUND", "User not found", 404));
    renderPage();

    expect(await screen.findByText(fr.profile.public.notFound)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: fr.profile.public.goBack })).toBeInTheDocument();
  });

  it("offers a retry when the read fails", async () => {
    get.mockRejectedValue(new ApiError("INTERNAL_SERVER_ERROR", "boom", 500));
    renderPage();

    expect(await screen.findByRole("button", { name: /Réessayer/ })).toBeInTheDocument();
  });
});
