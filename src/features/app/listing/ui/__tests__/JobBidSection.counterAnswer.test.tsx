import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import type { Job, Offer } from "../../types";

/**
 * T12 of the December review sheet: once the carrier accepts the client's
 * counter-price, their own card on the job page must not say « Vous avez
 * proposé X » — X is the client's price, which they accepted.
 */

const mine: { offer: Partial<Offer> | null } = { offer: null };

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { roles: ["carrier"] }, isLoading: false }),
}));
vi.mock("@/features/app/offers/ui", () => ({
  TakeJobPanel: () => null,
  SubmitOfferForm: () => null,
}));
vi.mock("@/features/app/carrier/ui/CounterResponse", () => ({
  CounterResponse: () => null,
}));
vi.mock("@/features/app/offers/hooks/useCarrierOffers", () => ({
  useMyOffers: () => ({ data: mine.offer ? [mine.offer] : [] }),
  useWithdrawOffer: () => ({ isPending: false, mutate: vi.fn() }),
}));

import { JobBidSection } from "../JobBidSection";

const JOB = {
  id: "job_1",
  shipperId: "requester-1",
  status: "open",
  origin: "direct",
} as Job;

function renderWith(counterAnswer: Offer["counterAnswer"]) {
  mine.offer = {
    id: "o1",
    listingId: "job_1",
    status: "pending",
    priceCents: 16_000,
    counterPriceCents: null,
    counterAnswer,
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="fr" messages={fr}>
        <JobBidSection job={JOB} viewerId="carrier-1" />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("the carrier's own bid after a counter-price (T12)", () => {
  it("says the client's price was accepted, not proposed", () => {
    renderWith("accepted");
    expect(screen.getByText(/Vous avez accepté le prix du client/)).toBeInTheDocument();
    expect(screen.queryByText(/Vous avez proposé/)).toBeNull();
  });

  it.each([null, "declined", "revised"] as const)(
    "keeps « Vous avez proposé » when the answer is %s",
    (answer) => {
      renderWith(answer);
      expect(screen.getByText(/Vous avez proposé/)).toBeInTheDocument();
    }
  );
});
