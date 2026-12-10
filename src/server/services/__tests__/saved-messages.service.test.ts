import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A person's own reusable messages (docs/specs/saved_messages_spec.md §6):
 * starters written once and by role, a limit, and nobody else's rows.
 */

const dal = vi.hoisted(() => ({
  listLive: vi.fn(),
  starterKeys: vi.fn(),
  countLive: vi.fn(),
  create: vi.fn(),
  createStarters: vi.fn(),
  updateBody: vi.fn(),
  softDelete: vi.fn(),
}));
const users = vi.hoisted(() => ({ getUserById: vi.fn() }));

vi.mock("@/server/dal/saved-messages.dal", () => ({ savedMessagesDal: dal }));
vi.mock("@/server/dal/users.dal", () => users);

import { savedMessagesService } from "../saved-messages.service";
import { SAVED_MESSAGE_LIMIT, savedMessageInputSchema } from "@/server/dto/saved-messages.dto";

const ME = { userId: "u1" };
const seeded = () =>
  (dal.createStarters.mock.calls[0]?.[0] ?? []).map((r: { starterKey: string }) => r.starterKey);

beforeEach(() => {
  vi.clearAllMocks();
  dal.listLive.mockResolvedValue([]);
  dal.starterKeys.mockResolvedValue([]);
  dal.countLive.mockResolvedValue(0);
  users.getUserById.mockResolvedValue({ roles: [{ role: "shipper" }] });
});

describe("savedMessagesService.list", () => {
  it("writes the two requester starters for an account that has none", async () => {
    await savedMessagesService.list(ME);

    expect(seeded()).toEqual(["requester.availability", "requester.confirmPickup"]);
    expect(dal.createStarters.mock.calls[0][0].every((r: { userId: string }) => r.userId === "u1")).toBe(true);
  });

  it("adds the carrier starters for a carrier or a driver", async () => {
    users.getUserById.mockResolvedValue({ roles: [{ role: "shipper" }, { role: "carrier" }] });

    await savedMessagesService.list(ME);

    expect(seeded()).toEqual([
      "requester.availability",
      "requester.confirmPickup",
      "carrier.canTake",
      "carrier.onMyRoute",
      "carrier.details",
    ]);
  });

  it("never writes a starter twice, deleted or not", async () => {
    // `starterKeys` counts soft-deleted rows: a starter someone removed stays removed.
    dal.starterKeys.mockResolvedValue(["requester.availability", "requester.confirmPickup"]);

    await savedMessagesService.list(ME);

    expect(seeded()).toEqual([]);
  });

  it("gives a requester who became a carrier the carrier starters then", async () => {
    dal.starterKeys.mockResolvedValue(["requester.availability", "requester.confirmPickup"]);
    users.getUserById.mockResolvedValue({ roles: [{ role: "driver" }] });

    await savedMessagesService.list(ME);

    expect(seeded()).toEqual(["carrier.canTake", "carrier.onMyRoute", "carrier.details"]);
  });

  it("returns the text and the id, and nothing about whose it is", async () => {
    dal.listLive.mockResolvedValue([
      { id: "m1", userId: "u1", body: "Bonjour", starterKey: null, deletedAt: null },
    ]);

    await expect(savedMessagesService.list(ME)).resolves.toEqual([{ id: "m1", body: "Bonjour" }]);
    expect(dal.listLive).toHaveBeenCalledWith("u1");
  });
});

describe("savedMessagesService writes", () => {
  it("keeps one more, under the viewer's own id", async () => {
    dal.create.mockImplementation(async (row) => row);

    const view = await savedMessagesService.create({ body: "Bonjour" }, ME);

    expect(view.body).toBe("Bonjour");
    expect(dal.create).toHaveBeenCalledWith(expect.objectContaining({ userId: "u1", body: "Bonjour" }));
  });

  it("refuses one past the limit", async () => {
    dal.countLive.mockResolvedValue(SAVED_MESSAGE_LIMIT);

    await expect(savedMessagesService.create({ body: "x" }, ME)).rejects.toMatchObject({
      code: "SAVED_MESSAGE_LIMIT",
      status: 409,
    });
    expect(dal.create).not.toHaveBeenCalled();
  });

  it("answers 404, never 403, for a message that is not the viewer's", async () => {
    dal.updateBody.mockResolvedValue(undefined);
    dal.softDelete.mockResolvedValue(undefined);

    await expect(savedMessagesService.update("theirs", { body: "x" }, ME)).rejects.toMatchObject({
      code: "SAVED_MESSAGE_NOT_FOUND",
      status: 404,
    });
    await expect(savedMessagesService.remove("theirs", ME)).rejects.toMatchObject({
      code: "SAVED_MESSAGE_NOT_FOUND",
      status: 404,
    });
    // The owner travels into the WHERE: a foreign id touches nothing.
    expect(dal.updateBody).toHaveBeenCalledWith("theirs", "u1", "x");
    expect(dal.softDelete).toHaveBeenCalledWith("theirs", "u1");
  });
});

describe("savedMessageInputSchema", () => {
  it("trims, and refuses an empty or over-long text", () => {
    expect(savedMessageInputSchema.parse({ body: "  Bonjour  " }).body).toBe("Bonjour");
    expect(savedMessageInputSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(savedMessageInputSchema.safeParse({ body: "x".repeat(1001) }).success).toBe(false);
  });
});
