import { beforeEach, describe, expect, it, vi } from "vitest";

const dal = vi.hoisted(() => ({
  liveRunIds: vi.fn(),
  unawardedListingIds: vi.fn(),
  strip: vi.fn(),
}));
vi.mock("@/db", () => ({
  db: { transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn("tx")) },
}));
vi.mock("@/server/dal/account-closure.dal", () => ({ accountClosureDal: dal }));
vi.mock("@/server/dal/offers.dal", () => ({
  offersDal: { withdrawAllPendingForCarrier: vi.fn() },
}));
vi.mock("@/server/dal/users.dal", () => ({ getUserById: vi.fn(), deleteUser: vi.fn() }));
vi.mock("@/server/services/listings.service", () => ({
  listingsService: { cancelListing: vi.fn() },
}));
vi.mock("@/server/services/email.service", () => ({
  emailService: { sendAccountDeletedEmail: vi.fn() },
}));

import { accountClosureService } from "../account-closure.service";
import { offersDal } from "@/server/dal/offers.dal";
import * as usersDal from "@/server/dal/users.dal";
import { listingsService } from "@/server/services/listings.service";
import { emailService } from "@/server/services/email.service";

/**
 * account_deletion_spec.md — an account is deleted in place, by its owner or
 * an admin, and the person is told by e-mail.
 */

const USER = { id: "u1", email: "jean@example.test", name: "Jean Dupont", roles: [{ role: "shipper" }], deletedAt: null };
const ADMIN = { id: "admin", email: "a@example.test", name: "Admin", roles: [{ role: "admin" }], deletedAt: null };
const OWN = { userId: "u1", email: "jean@example.test", borrowed: false };

function accounts(...rows: (typeof USER)[]) {
  vi.mocked(usersDal.getUserById).mockImplementation(
    async (id: string) => rows.find((row) => row.id === id) as never
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  accounts(USER, ADMIN);
  dal.liveRunIds.mockResolvedValue([]);
  dal.unawardedListingIds.mockResolvedValue([]);
  vi.mocked(emailService.sendAccountDeletedEmail).mockResolvedValue(true as never);
});

describe("accountClosureService.closeOwn", () => {
  it("strips the account, keeps the row, and confirms by e-mail", async () => {
    const result = await accountClosureService.closeOwn(OWN, " Jean@Example.test ");

    expect(result).toEqual({ id: "u1", email: "jean@example.test", emailed: true });
    expect(dal.strip).toHaveBeenCalledWith("u1", "jean@example.test", "tx");
    expect(offersDal.withdrawAllPendingForCarrier).toHaveBeenCalledWith("u1", "tx");
    expect(usersDal.deleteUser).not.toHaveBeenCalled();
    // To the address the account had, before it was replaced.
    expect(emailService.sendAccountDeletedEmail).toHaveBeenCalledWith("jean@example.test", {
      recipientName: "Jean Dupont",
      by: "self",
    });
  });

  it("refuses an e-mail that is not the account's, and touches nothing", async () => {
    await expect(accountClosureService.closeOwn(OWN, "other@example.test")).rejects.toMatchObject({
      code: "CONFIRMATION_MISMATCH",
      status: 400,
    });
    expect(dal.strip).not.toHaveBeenCalled();
    expect(emailService.sendAccountDeletedEmail).not.toHaveBeenCalled();
  });

  it("refuses a borrowed session", async () => {
    await expect(
      accountClosureService.closeOwn({ ...OWN, borrowed: true }, OWN.email)
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(dal.strip).not.toHaveBeenCalled();
  });

  it("refuses while a run is under way, before cancelling anything", async () => {
    dal.liveRunIds.mockResolvedValue(["s1"]);
    dal.unawardedListingIds.mockResolvedValue(["l1"]);

    await expect(accountClosureService.closeOwn(OWN, OWN.email)).rejects.toMatchObject({
      code: "ACCOUNT_HAS_LIVE_RUNS",
      status: 409,
    });
    expect(listingsService.cancelListing).not.toHaveBeenCalled();
    expect(dal.strip).not.toHaveBeenCalled();
  });

  it("stops if a run starts between the check and the write", async () => {
    dal.liveRunIds.mockResolvedValueOnce([]).mockResolvedValueOnce(["s9"]);

    await expect(accountClosureService.closeOwn(OWN, OWN.email)).rejects.toMatchObject({
      code: "ACCOUNT_HAS_LIVE_RUNS",
    });
    expect(dal.strip).not.toHaveBeenCalled();
    expect(emailService.sendAccountDeletedEmail).not.toHaveBeenCalled();
  });

  it("cancels the requests nobody has taken, as their owner", async () => {
    dal.unawardedListingIds.mockResolvedValue(["l1", "l2"]);
    await accountClosureService.closeOwn(OWN, OWN.email);

    expect(listingsService.cancelListing).toHaveBeenCalledWith("u1", "l1");
    expect(listingsService.cancelListing).toHaveBeenCalledWith("u1", "l2");
  });

  it("refuses an admin's own account", async () => {
    await expect(
      accountClosureService.closeOwn({ userId: "admin", email: ADMIN.email, borrowed: false }, ADMIN.email)
    ).rejects.toMatchObject({ code: "CANNOT_DELETE_ADMIN", status: 403 });
  });

  it("refuses an account already deleted", async () => {
    accounts({ ...USER, deletedAt: new Date() as never });
    await expect(accountClosureService.closeOwn(OWN, OWN.email)).rejects.toMatchObject({
      code: "ACCOUNT_ALREADY_DELETED",
      status: 409,
    });
  });

  it("is done even when the mail cannot be sent", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(emailService.sendAccountDeletedEmail).mockRejectedValue(new Error("resend down"));

    const result = await accountClosureService.closeOwn(OWN, OWN.email);
    expect(result.emailed).toBe(false);
    expect(dal.strip).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("accountClosureService.closeByAdmin", () => {
  it("deletes somebody else's account and says the team did it", async () => {
    await accountClosureService.closeByAdmin("admin", "u1");

    expect(dal.strip).toHaveBeenCalledWith("u1", "jean@example.test", "tx");
    expect(emailService.sendAccountDeletedEmail).toHaveBeenCalledWith("jean@example.test", {
      recipientName: "Jean Dupont",
      by: "admin",
    });
  });

  it("refuses anyone who is not an admin", async () => {
    await expect(accountClosureService.closeByAdmin("u1", "admin")).rejects.toMatchObject({
      code: "NOT_ADMIN",
      status: 403,
    });
  });

  it("refuses the admin's own account and an unknown one", async () => {
    await expect(accountClosureService.closeByAdmin("admin", "admin")).rejects.toMatchObject({
      code: "SELF_DELETE_NOT_ALLOWED",
    });
    await expect(accountClosureService.closeByAdmin("admin", "nobody")).rejects.toMatchObject({
      code: "USER_NOT_FOUND",
      status: 404,
    });
  });

  it("refuses the Expedion system account", async () => {
    vi.stubEnv("EXPEDION_SYSTEM_USER_ID", "u1");
    await expect(accountClosureService.closeByAdmin("admin", "u1")).rejects.toMatchObject({
      code: "CANNOT_DELETE_SYSTEM_USER",
    });
    vi.unstubAllEnvs();
  });
});
