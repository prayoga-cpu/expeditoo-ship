import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../../../messages/en.json";
import fr from "../../../../../../messages/fr.json";
import type { WithdrawalBalance } from "../../api/withdrawals.api";

import { WithdrawalPanel } from "../WithdrawalPanel";

const balance: {
  data: WithdrawalBalance | undefined;
  isLoading: boolean;
  isError: boolean;
  isRefetching: boolean;
  refetch: () => void;
} = {
  data: undefined,
  isLoading: false,
  isError: false,
  isRefetching: false,
  refetch: vi.fn(),
};

const startAutoPayout = vi.fn();
const openDashboard = vi.fn();

vi.mock("../../hooks/useWithdrawals", () => ({
  useWithdrawalBalance: () => balance,
  useRequestWithdrawal: () => ({ mutate: vi.fn(), isPending: false }),
  useStartAutoPayout: () => ({ mutate: startAutoPayout, isPending: false, isSuccess: false }),
  usePayoutDashboard: () => ({ mutate: openDashboard, isPending: false, isSuccess: false }),
}));

const BALANCE: WithdrawalBalance = {
  availableCents: 24_000,
  deliveries: 2,
  heldCents: 0,
  heldDeliveries: 0,
  minimumCents: 2_000,
  canRequest: true,
  openRequest: null,
  history: [],
  hasEverEarned: true,
  carrierStatus: "approved",
  autoPayout: "off",
  autoPayoutHoldHours: 48,
};

/** Nothing has ever landed: the state the empty screen is written for. */
const NOTHING: WithdrawalBalance = {
  ...BALANCE,
  availableCents: 0,
  deliveries: 0,
  canRequest: false,
  hasEverEarned: false,
};

function renderWith(locale: "en" | "fr" = "en", messages = en) {
  const onError = vi.fn<(error: Error) => void>();
  render(
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      onError={onError}
      timeZone="Europe/Paris"
    >
      <WithdrawalPanel />
    </NextIntlClientProvider>
  );
  return onError;
}

beforeEach(() => {
  vi.clearAllMocks();
  balance.data = BALANCE;
  balance.isLoading = false;
  balance.isError = false;
  balance.isRefetching = false;
});

describe("WithdrawalPanel", () => {
  it.each([
    ["en", en],
    ["fr", fr],
  ] as const)("resolves every message key in %s", (locale, messages) => {
    const onError = renderWith(locale, messages);

    expect(onError.mock.calls.map(([e]) => e.message)).toEqual([]);
  });

  it("shows the balance and the request button", () => {
    renderWith();

    expect(screen.getByText("Available to withdraw")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Request a withdrawal" })
    ).toBeEnabled();
  });

  it.each([
    ["the endpoint fails", { isError: true, data: undefined }],
    ["the payload is missing", { isError: false, data: undefined }],
  ])("explains itself and offers a retry when %s", (_case, state) => {
    // This is the regression that mattered: the panel used to `return null`,
    // so a 500 from /api/carrier/withdrawals rendered a completely blank page
    // — no heading, no error, nothing to press. The only evidence was the
    // browser console.
    Object.assign(balance, state);

    renderWith();

    expect(screen.getByText("Earnings unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again/ })).toBeEnabled();
  });

  it("never renders an empty document on failure", () => {
    balance.isError = true;
    balance.data = undefined;

    const { container } = render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Paris">
        <WithdrawalPanel />
      </NextIntlClientProvider>
    );

    expect(container).not.toBeEmptyDOMElement();
  });

  it("translates the failure, so a French driver is not shown English", () => {
    balance.isError = true;
    balance.data = undefined;

    const onError = renderWith("fr", fr);

    expect(screen.getByText("Gains indisponibles")).toBeInTheDocument();
    expect(onError.mock.calls.map(([e]) => e.message)).toEqual([]);
  });

  it("disables the retry while it is already refetching", () => {
    balance.isError = true;
    balance.data = undefined;
    balance.isRefetching = true;

    renderWith();

    expect(screen.getByRole("button", { name: /Try again/ })).toBeDisabled();
  });
});

// ========================================
// Nothing earned yet
// ========================================

describe("WithdrawalPanel, with nothing earned", () => {
  it.each([
    ["en", en, "Aucun gain"],
    ["fr", fr, "Nothing earned"],
  ] as const)(
    "resolves every empty-state message key in %s",
    (locale, messages, otherLocale) => {
      balance.data = { ...NOTHING, carrierStatus: null };

      const onError = renderWith(locale, messages);

      expect(onError.mock.calls.map(([e]) => e.message)).toEqual([]);
      // A missing key renders as the key itself, which the parity check above
      // catches — this catches the other half: copy left in one language.
      expect(screen.queryByText(new RegExp(otherLocale))).toBeNull();
    }
  );

  it("sends an approved driver to the job board rather than a greyed-out button", () => {
    balance.data = NOTHING;

    renderWith();

    expect(screen.getByText("Nothing earned yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse jobs" })).toHaveAttribute(
      "href",
      "/expedion"
    );
    // The dead end this replaced.
    expect(screen.queryByText("Available to withdraw")).toBeNull();
    expect(screen.queryByRole("button", { name: /Request a withdrawal/ })).toBeNull();
  });

  it.each([
    [null, "Become a driver"],
    ["draft", "Finish my application"],
    ["submitted", "Check my application"],
    ["under_review", "Check my application"],
    ["rejected", "Open my application"],
    ["suspended", "Open my application"],
  ] as const)(
    "points a %s applicant at their application, not at a board they cannot bid on",
    (carrierStatus, cta) => {
      balance.data = { ...NOTHING, carrierStatus };

      renderWith();

      expect(screen.getByRole("link", { name: cta })).toHaveAttribute(
        "href",
        "/carrier/application"
      );
    }
  );

  it("shows the card, not the pitch, to a driver whose payouts are already claimed", () => {
    // `deliveries` counts unclaimed payouts only, so this driver reads as
    // €0.00 from no deliveries — but they have earned, and telling them
    // otherwise would be worse than the number.
    balance.data = {
      ...NOTHING,
      hasEverEarned: true,
      openRequest: {
        id: "wd-1",
        carrierId: "c-1",
        amountCents: 24_000,
        currency: "EUR",
        status: "requested",
        reference: null,
        decisionNote: null,
        createdAt: new Date("2026-08-01").toISOString(),
        decidedAt: null,
        paidAt: null,
      },
    };

    renderWith();

    expect(screen.getByText("Available to withdraw")).toBeInTheDocument();
    expect(screen.queryByText("Nothing earned yet")).toBeNull();
  });

  it("shows the card to a driver with a past withdrawal and no live payout", () => {
    balance.data = {
      ...NOTHING,
      history: [
        {
          id: "wd-0",
          carrierId: "c-1",
          amountCents: 24_000,
          currency: "EUR",
          status: "paid",
          reference: "VIR-2026-0001",
          decisionNote: null,
          createdAt: new Date("2026-07-01").toISOString(),
          decidedAt: new Date("2026-07-02").toISOString(),
          paidAt: new Date("2026-07-02").toISOString(),
        },
      ],
    };

    renderWith();

    expect(screen.getByText("Past withdrawals")).toBeInTheDocument();
    expect(screen.queryByText("Nothing earned yet")).toBeNull();
  });

  it("lays a past withdrawal out as a row at every width, not a column from `sm` (L2)", () => {
    balance.data = {
      ...NOTHING,
      history: [
        {
          id: "wd-0",
          carrierId: "c-1",
          amountCents: 24_000,
          currency: "EUR",
          status: "paid",
          reference: null,
          decisionNote: null,
          createdAt: new Date("2026-07-01").toISOString(),
          decidedAt: null,
          paidAt: null,
        },
      ],
    };

    renderWith();

    const row = screen.getByTestId("withdrawal-row");
    expect(row.className).toMatch(/(^|\s)flex-row(\s|$)/);
    expect(row.className).not.toMatch(/(^|\s)flex-col(\s|$)/);
    expect(row.className).not.toMatch(/max-sm:flex-row/);
  });

  it("shows the failure, not the pitch, when the call broke", () => {
    // Order matters: an unreachable endpoint is not an empty balance, and a
    // driver with money must never be told they have never earned any.
    balance.isError = true;
    balance.data = undefined;

    renderWith();

    expect(screen.getByText("Earnings unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Nothing earned yet")).toBeNull();
  });
});

/** client_feedback_2026_10_29_spec.md §N4 — pay held by a reported problem. */
describe("WithdrawalPanel · held payouts", () => {
  it("says how much a reported problem is holding", () => {
    balance.data = { ...BALANCE, heldCents: 9_000, heldDeliveries: 1 };
    renderWith();
    expect(screen.getByText(/held: a problem was reported/)).toBeInTheDocument();
  });

  it("says nothing when nothing is held", () => {
    balance.data = BALANCE;
    renderWith();
    expect(screen.queryByText(/held: a problem was reported/)).not.toBeInTheDocument();
  });
});

/** automatic_payouts_spec.md §4 — STATUS K1, 2026-12-10. */
describe("WithdrawalPanel · automatic transfer", () => {
  it("offers an approved carrier the activation, naming the 48 h", () => {
    renderWith();

    const card = screen.getByTestId("auto-payout");
    expect(card).toHaveAttribute("data-state", "off");
    expect(card.textContent).toContain("48 h after delivery");
    screen.getByRole("button", { name: "Turn on automatic transfers" }).click();
    expect(startAutoPayout).toHaveBeenCalledTimes(1);
  });

  it("offers it before the first delivery too", () => {
    balance.data = NOTHING;
    renderWith();

    expect(screen.getByText("Nothing earned yet")).toBeInTheDocument();
    expect(screen.getByTestId("auto-payout")).toBeInTheDocument();
  });

  it("does not offer it to someone who is not approved", () => {
    balance.data = { ...BALANCE, carrierStatus: "under_review" };
    renderWith();

    expect(screen.queryByTestId("auto-payout")).toBeNull();
  });

  it("asks to finish an account that is opened and not validated", () => {
    balance.data = { ...BALANCE, autoPayout: "pending" };
    renderWith();

    expect(screen.getByText("To finish")).toBeInTheDocument();
    screen.getByRole("button", { name: "Finish the activation" }).click();
    expect(startAutoPayout).toHaveBeenCalledTimes(1);
  });

  it("once on, leads to Stripe's dashboard and says what the balance holds", () => {
    balance.data = { ...BALANCE, autoPayout: "active" };
    renderWith();

    expect(screen.getByText("On")).toBeInTheDocument();
    expect(screen.getByText(/waiting for their automatic transfer/)).toBeInTheDocument();
    screen.getByRole("button", { name: "Manage my payment account" }).click();
    expect(openDashboard).toHaveBeenCalledTimes(1);
    expect(startAutoPayout).not.toHaveBeenCalled();
  });

  it("keeps the card for an account opened before a suspension", () => {
    balance.data = { ...BALANCE, carrierStatus: "suspended", autoPayout: "active" };
    renderWith();

    expect(screen.getByTestId("auto-payout")).toHaveAttribute("data-state", "active");
  });
});
