import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/server/dal/user-contact.dal", () => ({ userContactDal: {} }));
vi.mock("@/server/services/user.service", () => ({ hasAnyRole: vi.fn() }));
vi.mock("@/server/services/addresses.service", () => ({
  addressesService: { create: vi.fn() },
}));

import { requiredContactService } from "../required-contact.service";
import { UserContactError } from "../user-contact.service";
import { userContactDal } from "@/server/dal/user-contact.dal";
import { hasAnyRole } from "@/server/services/user.service";
import { addressesService } from "@/server/services/addresses.service";

/**
 * required_contact_spec.md — a phone and an address are required of every
 * account that uses the app; an account without them is asked before it goes
 * on. Staff and a borrowed session are not asked.
 */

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

const address = { street: "12 rue des Lilas", zip: "69003", city: "Lyon", country: "France" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(hasAnyRole).mockResolvedValue(false);
  Object.assign(userContactDal, {
    phoneOf: vi.fn().mockResolvedValue(null),
    getForStaff: vi.fn().mockResolvedValue(extra()),
    upsertDetails: vi.fn(),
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

describe("requiredContactService.status", () => {
  it("asks a new account for both", async () => {
    expect(await requiredContactService.status("u", false)).toEqual({
      complete: false,
      missing: { phone: true, address: true },
    });
  });

  it("asks only for what is missing", async () => {
    vi.mocked(userContactDal.phoneOf).mockResolvedValue("+33612345678");
    const status = await requiredContactService.status("u", false);
    expect(status.missing).toEqual({ phone: false, address: true });
  });

  it("counts a driver file's phone and address", async () => {
    vi.mocked(userContactDal.getForStaff).mockResolvedValue(
      extra({ carrierPhone: "+33612345678", carrierAddressLine: "12 rue des Lilas" }) as never
    );
    expect((await requiredContactService.status("u", false)).complete).toBe(true);
  });

  it("counts a saved address", async () => {
    vi.mocked(userContactDal.phoneOf).mockResolvedValue("+33612345678");
    vi.mocked(userContactDal.getForStaff).mockResolvedValue(extra({ saved: address }) as never);
    expect((await requiredContactService.status("u", false)).complete).toBe(true);
  });

  it("never asks staff", async () => {
    vi.mocked(hasAnyRole).mockResolvedValue(true);
    expect((await requiredContactService.status("u", false)).complete).toBe(true);
    expect(hasAnyRole).toHaveBeenCalledWith("u", ["admin", "operator", "support", "finance"]);
    expect(userContactDal.getForStaff).not.toHaveBeenCalled();
  });

  it("never asks a borrowed session, and reads nothing for it", async () => {
    expect((await requiredContactService.status("u", true)).complete).toBe(true);
    expect(hasAnyRole).not.toHaveBeenCalled();
    expect(userContactDal.phoneOf).not.toHaveBeenCalled();
  });

  it("says when the account is gone", async () => {
    vi.mocked(userContactDal.getForStaff).mockResolvedValue(undefined as never);
    expect(await codeFrom(() => requiredContactService.status("u", false))).toBe("USER_NOT_FOUND");
  });
});

describe("requiredContactService.complete", () => {
  it("saves the phone and a default « home » address", async () => {
    await requiredContactService.complete("u", { phone: "+33612345678", address });

    expect(userContactDal.upsertDetails).toHaveBeenCalledWith("u", { phone: "+33612345678" });
    expect(addressesService.create).toHaveBeenCalledWith("u", {
      label: "home",
      ...address,
      isDefault: true,
    });
  });

  it("refuses an answer that leaves a missing part out, and writes nothing", async () => {
    expect(
      await codeFrom(() => requiredContactService.complete("u", { phone: "+33612345678" }))
    ).toBe("REQUIRED_CONTACT_MISSING");
    expect(userContactDal.upsertDetails).not.toHaveBeenCalled();
    expect(addressesService.create).not.toHaveBeenCalled();
  });

  it("never overwrites what the account already has", async () => {
    vi.mocked(userContactDal.phoneOf).mockResolvedValue("+33698765432");
    await requiredContactService.complete("u", { phone: "+33612345678", address });

    expect(userContactDal.upsertDetails).not.toHaveBeenCalled();
    expect(addressesService.create).toHaveBeenCalledTimes(1);
  });

  it("refuses a phone that is not one", async () => {
    await expect(
      requiredContactService.complete("u", { phone: "12", address })
    ).rejects.toThrow();
    expect(userContactDal.upsertDetails).not.toHaveBeenCalled();
  });

  it("refuses an address with no street or town", async () => {
    await expect(
      requiredContactService.complete("u", {
        phone: "+33612345678",
        address: { ...address, street: "", city: "" },
      })
    ).rejects.toThrow();
    expect(addressesService.create).not.toHaveBeenCalled();
  });

  it("accepts no extra field", async () => {
    await expect(
      requiredContactService.complete("u", { phone: "+33612345678", address, userId: "other" })
    ).rejects.toThrow();
  });
});
