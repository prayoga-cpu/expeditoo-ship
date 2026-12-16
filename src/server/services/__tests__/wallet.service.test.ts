import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  dal: {
    balance: vi.fn(),
    insert: vi.fn(),
    getById: vi.fn(),
    listForUser: vi.fn(),
    countPendingTransfers: vi.fn(),
    attachSession: vi.fn(),
    settle: vi.fn(),
    pendingTransfers: vi.fn(),
  },
  hasRole: vi.fn(),
  mock: vi.fn(),
  stripe: { checkout: { sessions: { create: vi.fn(), retrieve: vi.fn() } } },
}));

vi.mock("@/server/dal/wallet.dal", () => ({ walletDal: m.dal }));
vi.mock("@/server/dal/users.dal", () => ({ userHasRole: m.hasRole }));
vi.mock("@/lib/stripe", () => ({ stripe: m.stripe }));
vi.mock("@/lib/stripe/mock-payments", () => ({ isMockPaymentsEnabled: m.mock }));
vi.mock("@/db", () => ({
  db: { select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ email: "a@b.test" }] }) }) }) },
}));

import { walletService } from "../wallet.service";

const row = (over: Record<string, unknown> = {}) => ({
  id: "w1",
  userId: "u1",
  kind: "topup",
  method: "card",
  amountCents: 5000,
  status: "pending",
  reference: "PF-ABCDEFGH",
  stripeCheckoutSessionId: "cs_1",
  stripePaymentIntentId: null,
  paymentId: null,
  note: null,
  settledBy: null,
  createdAt: new Date("2026-12-16T10:00:00Z"),
  settledAt: null,
  ...over,
});

const code = async (run: () => Promise<unknown>) => {
  try {
    await run();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return "did not throw";
};

beforeEach(() => {
  vi.clearAllMocks();
  m.dal.balance.mockResolvedValue(0);
  m.dal.insert.mockImplementation(async (values) => row(values));
  m.dal.countPendingTransfers.mockResolvedValue(0);
  m.dal.settle.mockImplementation(async (_id, status) => row({ status, settledAt: new Date() }));
  m.mock.mockReturnValue(false);
  m.hasRole.mockResolvedValue(false);
  process.env.WALLET_BANK_HOLDER = "Expeditop";
  process.env.WALLET_BANK_IBAN = "FR7600000000000000000000000";
  process.env.WALLET_BANK_BIC = "TESTFRPP";
});

describe("walletService.startTopup (wallet_spec.md §2–3)", () => {
  it("refuses an amount under the minimum or over the maximum", async () => {
    for (const amountCents of [999, 500_001]) {
      expect(await code(() => walletService.startTopup("u1", { amountCents, method: "card" }))).toBe(
        "TOPUP_AMOUNT_OUT_OF_RANGE"
      );
    }
    expect(m.dal.insert).not.toHaveBeenCalled();
  });

  it("refuses a top-up that would take the balance over its ceiling", async () => {
    m.dal.balance.mockResolvedValue(990_000);
    expect(
      await code(() => walletService.startTopup("u1", { amountCents: 20_000, method: "card" }))
    ).toBe("WALLET_BALANCE_LIMIT");
  });

  it("opens a Checkout session for a card and credits nothing yet", async () => {
    m.stripe.checkout.sessions.create.mockResolvedValue({ id: "cs_9", url: "https://checkout.test/x" });

    const result = await walletService.startTopup("u1", { amountCents: 5000, method: "card" });

    expect(m.dal.insert.mock.calls[0][0]).toMatchObject({ status: "pending", method: "card", amountCents: 5000 });
    const session = m.stripe.checkout.sessions.create.mock.calls[0][0];
    expect(session.line_items[0].price_data.unit_amount).toBe(5000);
    expect(session.payment_intent_data.metadata.purpose).toBe("wallet_topup");
    expect(result.checkoutUrl).toBe("https://checkout.test/x");
  });

  it("does not offer a bank transfer without the three bank variables", async () => {
    delete process.env.WALLET_BANK_IBAN;
    expect(
      await code(() => walletService.startTopup("u1", { amountCents: 5000, method: "bank_transfer" }))
    ).toBe("BANK_TRANSFER_UNAVAILABLE");
  });

  it("records a bank transfer as pending, with a reference, and caps the open ones", async () => {
    const result = await walletService.startTopup("u1", { amountCents: 5000, method: "bank_transfer" });
    expect(result.transaction.status).toBe("pending");
    expect(result.transaction.reference).toMatch(/^PF-[2-9A-HJ-NP-Z]{8}$/);

    m.dal.countPendingTransfers.mockResolvedValue(3);
    expect(
      await code(() => walletService.startTopup("u1", { amountCents: 5000, method: "bank_transfer" }))
    ).toBe("TOO_MANY_PENDING_TRANSFERS");
  });
});

describe("walletService.confirmCardTopup", () => {
  it("credits only what Stripe says is paid, for the amount on the row", async () => {
    m.dal.getById.mockResolvedValue(row());
    m.stripe.checkout.sessions.retrieve.mockResolvedValue({
      payment_status: "paid",
      amount_total: 5000,
      metadata: { walletTransactionId: "w1" },
      payment_intent: "pi_1",
    });

    const result = await walletService.confirmCardTopup("u1", "w1");

    expect(m.dal.settle).toHaveBeenCalledWith("w1", "completed", { stripePaymentIntentId: "pi_1" });
    expect(result.status).toBe("completed");
  });

  it("credits nothing for an unpaid session or another amount", async () => {
    m.dal.getById.mockResolvedValue(row());
    for (const session of [
      { payment_status: "unpaid", amount_total: 5000, metadata: { walletTransactionId: "w1" } },
      { payment_status: "paid", amount_total: 100, metadata: { walletTransactionId: "w1" } },
      { payment_status: "paid", amount_total: 5000, metadata: { walletTransactionId: "other" } },
    ]) {
      m.stripe.checkout.sessions.retrieve.mockResolvedValue(session);
      await walletService.confirmCardTopup("u1", "w1");
    }
    expect(m.dal.settle).not.toHaveBeenCalled();
  });

  it("answers 404 for someone else's top-up", async () => {
    m.dal.getById.mockResolvedValue(row({ userId: "someone-else" }));
    expect(await code(() => walletService.confirmCardTopup("u1", "w1"))).toBe("TOPUP_NOT_FOUND");
  });
});

describe("walletService.settleFromIntent (the webhook)", () => {
  const intent = (over: Record<string, unknown> = {}) =>
    ({
      id: "pi_1",
      currency: "eur",
      amount_received: 5000,
      metadata: { purpose: "wallet_topup", walletTransactionId: "w1", userId: "u1" },
      ...over,
    }) as never;

  it("ignores an intent that is not a wallet top-up", async () => {
    expect(await walletService.settleFromIntent(intent({ metadata: {} }))).toBe(false);
    expect(m.dal.settle).not.toHaveBeenCalled();
  });

  it("credits a matching intent", async () => {
    m.dal.getById.mockResolvedValue(row());
    expect(await walletService.settleFromIntent(intent())).toBe(true);
    expect(m.dal.settle).toHaveBeenCalledWith("w1", "completed", { stripePaymentIntentId: "pi_1" });
  });

  it("claims but does not credit an intent whose amount or owner differs", async () => {
    m.dal.getById.mockResolvedValue(row());
    expect(await walletService.settleFromIntent(intent({ amount_received: 100 }))).toBe(true);
    m.dal.getById.mockResolvedValue(row({ userId: "someone-else" }));
    expect(await walletService.settleFromIntent(intent())).toBe(true);
    expect(m.dal.settle).not.toHaveBeenCalled();
  });
});

describe("walletService.settleTransfer (finance)", () => {
  it("is refused to anyone but admin and finance", async () => {
    expect(await code(() => walletService.settleTransfer("u1", "w1", true))).toBe("FORBIDDEN");
    expect(await code(() => walletService.pendingTransfers("u1"))).toBe("FORBIDDEN");
  });

  it("credits a bank transfer once, and says so on a second press", async () => {
    m.hasRole.mockImplementation(async (_id: string, role: string) => role === "finance");
    m.dal.getById.mockResolvedValue(row({ method: "bank_transfer", stripeCheckoutSessionId: null }));

    await walletService.settleTransfer("fin", "w1", true);
    expect(m.dal.settle).toHaveBeenCalledWith("w1", "completed", { settledBy: "fin" });

    m.dal.settle.mockResolvedValue(undefined);
    expect(await code(() => walletService.settleTransfer("fin", "w1", true))).toBe("TOPUP_ALREADY_SETTLED");
  });

  it("never settles a card top-up by hand", async () => {
    m.hasRole.mockResolvedValue(true);
    m.dal.getById.mockResolvedValue(row());
    expect(await code(() => walletService.settleTransfer("fin", "w1", true))).toBe("TOPUP_NOT_FOUND");
  });
});

describe("what the owner reads", () => {
  it("carries no Stripe id and not who settled it", async () => {
    m.dal.listForUser.mockResolvedValue([row({ stripePaymentIntentId: "pi_1", settledBy: "fin" })]);
    const { transactions } = await walletService.overview("u1");
    expect(Object.keys(transactions[0]).sort()).toEqual(
      ["amountCents", "createdAt", "id", "kind", "method", "reference", "settledAt", "status"].sort()
    );
  });
});
