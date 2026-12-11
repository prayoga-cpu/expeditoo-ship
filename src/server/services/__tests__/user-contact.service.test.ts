import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({
  db: { transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn("tx")) },
}));
vi.mock("@/server/dal/user-contact.dal", () => ({ userContactDal: {} }));

import { userContactService, UserContactError } from "../user-contact.service";
import { userContactDal } from "@/server/dal/user-contact.dal";

/**
 * client_feedback_2026_10_spec.md §7b — a person's own phone and a relative's,
 * read and written by the owner, read by staff, by nobody else.
 */

const row = (over: Record<string, unknown> = {}) => ({
  name: "Jean Dupont",
  firstName: null,
  lastName: null,
  alias: null,
  phone: null,
  relativeName: null,
  relativePhone: null,
  relativePhone2: null,
  ...over,
});

const extra = (over: Record<string, unknown> = {}) => ({
  email: "jean@example.test",
  carrierStatus: null,
  carrierKind: null,
  carrierPhone: null,
  carrierAddressLine: null,
  carrierPostalCode: null,
  carrierCity: null,
  saved: null,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(userContactDal, {
    get: vi.fn().mockResolvedValue(row()),
    updateNames: vi.fn(),
    upsertDetails: vi.fn(),
    phoneOf: vi.fn().mockResolvedValue(null),
    getForStaff: vi.fn().mockResolvedValue(extra()),
  });
});

async function codeFrom(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (error) {
    if (error instanceof UserContactError) return error.code;
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("userContactService.updateOwn", () => {
  it("writes the names, re-composes `name`, and the phones, in one transaction", async () => {
    await userContactService.updateOwn("user-1", {
      firstName: "Marie",
      lastName: "Curie",
      phone: "+33612345678",
      relativeName: "Pierre Curie",
      relativePhone: "+33698765432",
    });

    expect(userContactDal.updateNames).toHaveBeenCalledWith(
      "user-1",
      { firstName: "Marie", lastName: "Curie", name: "Marie Curie" },
      "tx"
    );
    expect(userContactDal.upsertDetails).toHaveBeenCalledWith(
      "user-1",
      { phone: "+33612345678", relativeName: "Pierre Curie", relativePhone: "+33698765432" },
      "tx"
    );
  });

  it("clears a field sent empty and leaves an absent one alone", async () => {
    await userContactService.updateOwn("user-1", { relativePhone: "", alias: "" });

    expect(userContactDal.upsertDetails).toHaveBeenCalledWith(
      "user-1",
      { relativePhone: null },
      "tx"
    );
    expect(userContactDal.updateNames).toHaveBeenCalledWith("user-1", { alias: null }, "tx");
  });

  it("does not rewrite `name` from one part alone", async () => {
    await userContactService.updateOwn("user-1", { firstName: "Marie" });

    expect(userContactDal.updateNames).toHaveBeenCalledWith(
      "user-1",
      { firstName: "Marie" },
      "tx"
    );
  });

  it("refuses a phone that is not one, and an empty name", async () => {
    await expect(
      userContactService.updateOwn("user-1", { relativePhone: "12" })
    ).rejects.toThrow();
    await expect(userContactService.updateOwn("user-1", { lastName: " " })).rejects.toThrow();
    expect(userContactDal.upsertDetails).not.toHaveBeenCalled();
  });

  it("refuses a field it does not know", async () => {
    await expect(
      userContactService.updateOwn("user-1", { isVerified: true })
    ).rejects.toThrow();
  });
});

describe("userContactService.getForStaff", () => {
  it("answers an admin or an operator", async () => {
    vi.mocked(userContactDal.get).mockResolvedValue(row({ relativePhone: "+33698765432" }) as never);

    const view = await userContactService.getForStaff(
      { userId: "op", isAdmin: false, isOperator: true },
      "user-1"
    );
    expect(view.relativePhone).toBe("+33698765432");
  });

  it("refuses anyone else", async () => {
    expect(
      await codeFrom(() =>
        userContactService.getForStaff(
          { userId: "carrier", isAdmin: false, isOperator: false },
          "user-1"
        )
      )
    ).toBe("FORBIDDEN");
    expect(userContactDal.get).not.toHaveBeenCalled();
  });

  it("says when the account is gone", async () => {
    vi.mocked(userContactDal.get).mockResolvedValue(undefined as never);
    expect(
      await codeFrom(() =>
        userContactService.getForStaff({ userId: "a", isAdmin: true, isOperator: false }, "x")
      )
    ).toBe("USER_NOT_FOUND");
  });

  it("carries the e-mail, and says there is no driver file or address", async () => {
    const view = await userContactService.getForStaff(
      { userId: "a", isAdmin: true, isOperator: false },
      "user-1"
    );
    expect(view.email).toBe("jean@example.test");
    expect(view.driverFile).toBeNull();
    expect(view.savedAddress).toBeNull();
  });

  it("shows the driver file's own phone and address, and a saved address", async () => {
    vi.mocked(userContactDal.getForStaff).mockResolvedValue(
      extra({
        carrierStatus: "pending",
        carrierKind: "private",
        carrierPhone: "+33612345678",
        carrierAddressLine: "12 rue des Lilas",
        carrierPostalCode: "69003",
        carrierCity: "Lyon",
        saved: { street: "3 quai Sud", zip: "13002", city: "Marseille", country: "France" },
      }) as never
    );

    const view = await userContactService.getForStaff(
      { userId: "a", isAdmin: true, isOperator: false },
      "user-1"
    );
    expect(view.driverFile).toEqual({
      status: "pending",
      kind: "private",
      phone: "+33612345678",
      address: "12 rue des Lilas, 69003 Lyon",
    });
    expect(view.savedAddress).toBe("3 quai Sud, 13002 Marseille, France");
  });
});

describe("userContactService.adoptPhone", () => {
  it("gives the account the driver file's phone when it has none", async () => {
    await userContactService.adoptPhone("user-1", "+33612345678");
    expect(userContactDal.upsertDetails).toHaveBeenCalledWith("user-1", { phone: "+33612345678" });
  });

  it("never overwrites a phone the person gave", async () => {
    vi.mocked(userContactDal.phoneOf).mockResolvedValue("+33698765432");
    await userContactService.adoptPhone("user-1", "+33612345678");
    expect(userContactDal.upsertDetails).not.toHaveBeenCalled();
  });

  it("contains its own failure", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(userContactDal.phoneOf).mockRejectedValue(new Error("db down"));
    await expect(userContactService.adoptPhone("user-1", "+33612345678")).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
