import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

/**
 * T20 of the December review sheet: the driver's run page offers the review
 * that `/deliveries/[id]` already holds — on a delivered direct job, to the
 * carrier the reviews service says may write one.
 */

const answer: { data: unknown; enabled: boolean | undefined } = {
  data: undefined,
  enabled: undefined,
};

vi.mock("@/features/app/common/hooks/useCanReview", () => ({
  useCanReview: (_id: string, enabled?: boolean) => {
    answer.enabled = enabled;
    return { data: enabled ? answer.data : undefined };
  },
}));

import { RateClientLink } from "../RateClientLink";

function renderLink(
  status: string,
  origin: "direct" | "expedion" | undefined = "direct"
) {
  render(
    <NextIntlClientProvider locale="fr" messages={fr}>
      <RateClientLink shipmentId="ship-1" status={status} origin={origin} />
    </NextIntlClientProvider>
  );
}

describe("RateClientLink (T20)", () => {
  beforeEach(() => {
    answer.data = { canReview: true, role: "carrier", targetUserId: "shipper-1" };
    answer.enabled = undefined;
  });

  it("links a delivered direct run to the review on the delivery page", () => {
    renderLink("DELIVERED");

    const link = screen.getByRole("link", { name: /Noter le client/ });
    expect(link).toHaveAttribute("href", "/deliveries/ship-1");
  });

  it("says the review is sent once it is", () => {
    answer.data = { canReview: false, reason: "ALREADY_REVIEWED" };
    renderLink("DELIVERED");

    expect(screen.getByText("Noté")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows nothing to a driver who is not a party to the review", () => {
    answer.data = { canReview: false, reason: "NOT_A_PARTY_TO_SHIPMENT" };
    renderLink("DELIVERED");

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("Noté")).toBeNull();
  });

  it("does not ask on an escalated job", () => {
    renderLink("DELIVERED", "expedion");

    expect(answer.enabled).toBe(false);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("does not ask before the goods arrived", () => {
    renderLink("IN_TRANSIT");

    expect(answer.enabled).toBe(false);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
