import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The requester hears when a driver writes to them —
 * docs/specs/requester_message_alert_spec.md.
 */

const m = vi.hoisted(() => ({
  getByUserId: vi.fn(),
  getConversationById: vi.fn(),
  lastMessageAtBefore: vi.fn(),
  getUserById: vi.fn(),
  sendRequesterMessageEmail: vi.fn(),
  sendRequesterOfferEmail: vi.fn(),
  listByListing: vi.fn(),
}));
vi.mock("@/server/dal/carriers.dal", () => ({ carriersDal: { getByUserId: m.getByUserId } }));
vi.mock("@/server/dal/messages.dal", () => ({
  messagesDAL: {
    getConversationById: m.getConversationById,
    lastMessageAtBefore: m.lastMessageAtBefore,
  },
}));
vi.mock("@/server/dal/users.dal", () => ({ getUserById: m.getUserById }));
vi.mock("@/server/services/email.service", () => ({
  emailService: {
    sendRequesterMessageEmail: m.sendRequesterMessageEmail,
    sendRequesterOfferEmail: m.sendRequesterOfferEmail,
  },
}));
vi.mock("@/server/dal/offers.dal", () => ({ offersDal: { listByListing: m.listByListing } }));
vi.mock("@/server/services/account-policy", () => ({
  isSystemAccount: (id: string) => id === "system-account",
}));
// The alert imports the quiet window from here; the rest is not under test.
vi.mock("@/server/services/driver-alerts.service", () => ({
  MESSAGE_ALERT_QUIET_MS: 30 * 60 * 1000,
}));

import { requesterAlertsService } from "../requester-alerts.service";

const QUIET = 30 * 60 * 1000;
const NOW = new Date("2026-11-14T10:00:00.000Z");
const message = (over: Record<string, unknown> = {}) => ({
  conversationId: "conv-1",
  senderId: "driver-1",
  recipientId: "requester-1",
  sentAt: NOW,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.getConversationById.mockResolvedValue({
    listing: { title: "Canapé", shipperId: "requester-1", origin: "direct" },
  });
  m.getByUserId.mockResolvedValue({ id: "carrier-1" });
  m.lastMessageAtBefore.mockResolvedValue(null);
  m.getUserById.mockResolvedValue({ id: "requester-1", name: "Nicolas", email: "n@example.com" });
  m.sendRequesterMessageEmail.mockResolvedValue(true);
  m.sendRequesterOfferEmail.mockResolvedValue(true);
  m.listByListing.mockResolvedValue([]);
});

describe("requesterAlertsService.onDriverMessage", () => {
  it("emails the requester with the job and the link only — never the driver's words", async () => {
    const result = await requesterAlertsService.onDriverMessage(message());

    expect(result).toEqual({ email: true });
    expect(m.sendRequesterMessageEmail).toHaveBeenCalledWith("n@example.com", {
      recipientName: "Nicolas",
      jobTitle: "Canapé",
      url: expect.stringMatching(/\/messages\/conv-1$/),
    });
  });

  it.each([
    ["the requester writing", { senderId: "requester-1", recipientId: "driver-1" }, "FROM_REQUESTER"],
    ["no recipient", { recipientId: null }, "NO_RECIPIENT"],
    ["a message to someone who is not the requester", { recipientId: "other" }, "NOT_TO_REQUESTER"],
  ])("stays silent for %s", async (_name, over, reason) => {
    const result = await requesterAlertsService.onDriverMessage(message(over));

    expect(result).toEqual({ email: false, skippedReason: reason });
    expect(m.sendRequesterMessageEmail).not.toHaveBeenCalled();
  });

  it("stays silent on a thread with no job (support)", async () => {
    m.getConversationById.mockResolvedValue({ listing: null });

    expect((await requesterAlertsService.onDriverMessage(message())).skippedReason).toBe("NO_JOB");
    expect(m.sendRequesterMessageEmail).not.toHaveBeenCalled();
  });

  it("stays silent on an escalated job, whose owner is the system account", async () => {
    m.getConversationById.mockResolvedValue({
      listing: { title: "Canapé", shipperId: "requester-1", origin: "expedion" },
    });

    expect((await requesterAlertsService.onDriverMessage(message())).skippedReason).toBe(
      "NOT_A_DIRECT_REQUEST"
    );
    expect(m.sendRequesterMessageEmail).not.toHaveBeenCalled();
  });

  it("stays silent when the sender is not a driver", async () => {
    m.getByUserId.mockResolvedValue(undefined);

    expect((await requesterAlertsService.onDriverMessage(message())).skippedReason).toBe(
      "NOT_A_DRIVER"
    );
    expect(m.sendRequesterMessageEmail).not.toHaveBeenCalled();
  });

  it("sends one email for a burst, none within the quiet window of the last message", async () => {
    m.lastMessageAtBefore.mockResolvedValue(new Date(NOW.getTime() - QUIET + 1000));

    expect((await requesterAlertsService.onDriverMessage(message())).skippedReason).toBe(
      "RECENTLY_ALERTED"
    );
    expect(m.sendRequesterMessageEmail).not.toHaveBeenCalled();
  });

  it("alerts again once the quiet window has passed", async () => {
    m.lastMessageAtBefore.mockResolvedValue(new Date(NOW.getTime() - QUIET - 1000));

    expect((await requesterAlertsService.onDriverMessage(message())).email).toBe(true);
  });

  it("says so when the requester has no email on file", async () => {
    m.getUserById.mockResolvedValue({ id: "requester-1", name: "Nicolas", email: null });

    expect((await requesterAlertsService.onDriverMessage(message())).skippedReason).toBe("NO_EMAIL");
  });
});

describe("requesterAlertsService.onOfferEvent", () => {
  const listing = { id: "job-1", title: "Canapé", shipperId: "requester-1", origin: "direct" };
  const event = (over: Record<string, unknown> = {}) => ({
    kind: "received" as const,
    offerId: "o2",
    listing,
    detail: "propose 180,00 €",
    at: NOW,
    ...over,
  });

  it("emails the requester with the job, the outcome and a link to the job page", async () => {
    const result = await requesterAlertsService.onOfferEvent(event({ kind: "counter_answered" }));

    expect(result).toEqual({ email: true });
    expect(m.sendRequesterOfferEmail).toHaveBeenCalledWith("n@example.com", {
      kind: "counter_answered",
      recipientName: "Nicolas",
      jobTitle: "Canapé",
      url: expect.stringMatching(/\/listing\/job-1$/),
      detail: "propose 180,00 €",
    });
  });

  it("stays silent on an escalated job and on the system account's job", async () => {
    expect(
      (await requesterAlertsService.onOfferEvent(event({ listing: { ...listing, origin: "expedion" } })))
        .skippedReason
    ).toBe("NOT_A_DIRECT_REQUEST");
    expect(
      (await requesterAlertsService.onOfferEvent(event({ listing: { ...listing, shipperId: "system-account" } })))
        .skippedReason
    ).toBe("SYSTEM_ACCOUNT");
    expect(m.sendRequesterOfferEmail).not.toHaveBeenCalled();
    expect(m.getUserById).not.toHaveBeenCalled();
  });

  it("turns a burst of new offers into one email", async () => {
    m.listByListing.mockResolvedValue([
      { id: "o2", createdAt: NOW },
      { id: "o1", createdAt: new Date(NOW.getTime() - QUIET + 1000) },
    ]);

    expect((await requesterAlertsService.onOfferEvent(event())).skippedReason).toBe("RECENTLY_ALERTED");
    expect(m.sendRequesterOfferEmail).not.toHaveBeenCalled();
  });

  it("emails again once the quiet window has passed, or when a rival offer is newer", async () => {
    m.listByListing.mockResolvedValue([
      { id: "o3", createdAt: new Date(NOW.getTime() + 1000) },
      { id: "o2", createdAt: NOW },
      { id: "o1", createdAt: new Date(NOW.getTime() - QUIET - 1000) },
    ]);

    expect((await requesterAlertsService.onOfferEvent(event())).email).toBe(true);
  });

  it("never holds back a recommendation or an answer, however recent the last offer", async () => {
    m.listByListing.mockResolvedValue([{ id: "o1", createdAt: new Date(NOW.getTime() - 1000) }]);

    expect((await requesterAlertsService.onOfferEvent(event({ kind: "proposed" }))).email).toBe(true);
    expect(m.listByListing).not.toHaveBeenCalled();
  });

  it("says so when the requester has no email on file", async () => {
    m.getUserById.mockResolvedValue({ id: "requester-1", name: "Nicolas", email: null });

    expect((await requesterAlertsService.onOfferEvent(event())).skippedReason).toBe("NO_EMAIL");
  });
});
