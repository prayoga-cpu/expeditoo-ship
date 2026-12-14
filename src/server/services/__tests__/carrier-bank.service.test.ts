import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dal = vi.hoisted(() => ({ upsert: vi.fn(), get: vi.fn() }));
const carriers = vi.hoisted(() => ({ getById: vi.fn() }));
const roles = vi.hoisted(() => ({ userHasRole: vi.fn() }));
const history = vi.hoisted(() => ({ record: vi.fn() }));

vi.mock("@/server/dal/carrier-bank-accounts.dal", () => ({ carrierBankAccountsDal: dal }));
vi.mock("@/server/dal/carriers.dal", () => ({ carriersDal: carriers }));
vi.mock("@/server/dal/users.dal", () => roles);
vi.mock("@/server/services/carrier-file-history.service", () => ({
  carrierFileHistory: history,
}));

import { CarrierBankError, carrierBankService } from "../carrier-bank.service";

const hasRoles = (...held: string[]) =>
  roles.userHasRole.mockImplementation(async (_id: string, role: string) => held.includes(role));

beforeEach(() => {
  vi.clearAllMocks();
  process.env.BANK_DATA_KEY = randomBytes(32).toString("base64");
  carriers.getById.mockResolvedValue({ id: "c1" });
  history.record.mockResolvedValue(undefined);
});
afterEach(() => {
  delete process.env.BANK_DATA_KEY;
});

describe("carrierBankService.save", () => {
  it("stores the account encrypted, compacted and upper-cased", async () => {
    const stored = await carrierBankService.save("c1", {
      holderName: " Jean Dupont ",
      iban: "fr76 3000 6000 0112",
      bic: "bnpa frpp",
    });
    expect(stored).toBe(true);
    const row = dal.upsert.mock.calls[0][0];
    expect(row.holderName).toBe("Jean Dupont");
    expect(row.ibanEnc).not.toContain("FR76");
    expect(row.bicEnc).not.toContain("BNPA");
  });

  it("keeps nothing and says so when no key is configured", async () => {
    delete process.env.BANK_DATA_KEY;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await carrierBankService.save("c1", { holderName: "J", iban: "FR76", bic: "BNPAFRPP" })
    ).toBe(false);
    expect(dal.upsert).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("carrierBankService.reveal", () => {
  async function seed() {
    await carrierBankService.save("c1", {
      holderName: "Jean Dupont",
      iban: "FR76 3000 6000 0112",
      bic: "BNPAFRPP",
    });
    dal.get.mockResolvedValue(dal.upsert.mock.calls[0][0]);
  }

  it("returns the account in full to finance and writes who looked", async () => {
    await seed();
    hasRoles("finance");
    expect(await carrierBankService.reveal("u-fin", "c1")).toEqual({
      holderName: "Jean Dupont",
      accountNumber: "FR7630006000 0112".replace(" ", ""),
      bic: "BNPAFRPP",
    });
    expect(history.record).toHaveBeenCalledWith("c1", "bank_viewed", { actorId: "u-fin" });
  });

  it("lets an admin read it too", async () => {
    await seed();
    hasRoles("admin");
    await expect(carrierBankService.reveal("u-adm", "c1")).resolves.toBeTruthy();
  });

  it("refuses operator and support, and writes nothing", async () => {
    await seed();
    hasRoles("operator", "support");
    const refusal = await carrierBankService.reveal("u-op", "c1").catch((e) => e);
    // A typed error, so handleError answers 403 rather than a bare 500.
    expect(refusal).toBeInstanceOf(CarrierBankError);
    expect(refusal).toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(history.record).not.toHaveBeenCalled();
    expect(dal.get).not.toHaveBeenCalled();
  });

  it("answers 404 for an unknown driver and for one with no account on file", async () => {
    hasRoles("admin");
    carriers.getById.mockResolvedValue(null);
    await expect(carrierBankService.reveal("u", "nope")).rejects.toMatchObject({
      code: "CARRIER_NOT_FOUND",
    });
    carriers.getById.mockResolvedValue({ id: "c1" });
    dal.get.mockResolvedValue(null);
    await expect(carrierBankService.reveal("u", "c1")).rejects.toMatchObject({
      code: "BANK_ACCOUNT_NOT_ON_FILE",
    });
    expect(history.record).not.toHaveBeenCalled();
  });
});
