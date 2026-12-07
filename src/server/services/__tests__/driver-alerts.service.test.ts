import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Alerts to the driver, by email and text — client_feedback_2026_10_29_spec.md
 * §N7 and the decision of 30 October (email now, texts once Twilio exists).
 */

const m = vi.hoisted(() => ({
  getByUserId: vi.fn(),
  getConversationById: vi.fn(),
  lastMessageAtBefore: vi.fn(),
  send: vi.fn(),
  getUserById: vi.fn(),
  sendDriverAlertEmail: vi.fn(),
  listAvailableUserIds: vi.fn(),
  createNotification: vi.fn(),
}));
vi.mock("@/server/dal/carriers.dal", () => ({
  carriersDal: { getByUserId: m.getByUserId, listAvailableUserIds: m.listAvailableUserIds },
}));
vi.mock("@/server/services/notifications.service", () => ({
  notificationsService: { createNotification: m.createNotification },
}));
vi.mock("@/server/dal/messages.dal", () => ({
  messagesDAL: {
    getConversationById: m.getConversationById,
    lastMessageAtBefore: m.lastMessageAtBefore,
  },
}));
vi.mock("@/server/dal/users.dal", () => ({ getUserById: m.getUserById }));
vi.mock("@/server/services/email.service", () => ({
  emailService: { sendDriverAlertEmail: m.sendDriverAlertEmail },
}));
vi.mock("@/server/services/expedion-sms.service", () => ({
  expedionSmsService: { send: m.send },
}));

import { driverAlertsService, MESSAGE_ALERT_QUIET_MS } from "../driver-alerts.service";

const NOW = new Date("2026-10-30T10:00:00.000Z");
const message = (over: Record<string, unknown> = {}) => ({
  conversationId: "conv-1",
  senderId: "requester-1",
  recipientId: "driver-1",
  sentAt: NOW,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.getConversationById.mockResolvedValue({
    listing: { title: "Armoire", shipperId: "requester-1" },
  });
  m.getByUserId.mockResolvedValue({ contactPhone: "06 12 34 56 78" });
  m.lastMessageAtBefore.mockResolvedValue(null);
  // Twilio not configured: the state production is in today.
  m.send.mockResolvedValue({ sent: false, skippedReason: "TWILIO_NOT_CONFIGURED" });
  m.getUserById.mockResolvedValue({ id: "driver-1", name: "Paul", email: "paul@example.com" });
  m.sendDriverAlertEmail.mockResolvedValue(true);
});

describe("driverAlertsService.onNewMessage", () => {
  it("emails the driver when their client writes, and texts once Twilio exists", async () => {
    const result = await driverAlertsService.onNewMessage(message());
    expect(result).toEqual({ sms: false, email: true });
    expect(m.sendDriverAlertEmail).toHaveBeenCalledWith(
      "paul@example.com",
      expect.objectContaining({ kind: "message", jobTitle: "Armoire", url: expect.stringContaining("/messages/conv-1") })
    );

    m.send.mockResolvedValue({ sent: true, sid: "SM1" });
    expect((await driverAlertsService.onNewMessage(message())).sms).toBe(true);
    expect(m.send.mock.calls[0][1]).toContain("« Armoire »");
  });

  it("alerts nobody when the driver is the one writing", async () => {
    const result = await driverAlertsService.onNewMessage(
      message({ senderId: "driver-1", recipientId: "requester-1" })
    );
    expect(result.skippedReason).toBe("NOT_FROM_REQUESTER");
    expect(m.send).not.toHaveBeenCalled();
    expect(m.sendDriverAlertEmail).not.toHaveBeenCalled();
  });

  it("alerts nobody on a thread with no job, or to someone who is not a driver", async () => {
    m.getConversationById.mockResolvedValue({ listing: null });
    await driverAlertsService.onNewMessage(message());
    m.getConversationById.mockResolvedValue({ listing: { title: "A", shipperId: "requester-1" } });
    m.getByUserId.mockResolvedValue(undefined);
    expect((await driverAlertsService.onNewMessage(message())).skippedReason).toBe("NOT_A_DRIVER");
    expect(m.sendDriverAlertEmail).not.toHaveBeenCalled();
  });

  it("turns a burst of messages into one alert", async () => {
    m.lastMessageAtBefore.mockResolvedValue(new Date(NOW.getTime() - MESSAGE_ALERT_QUIET_MS + 60_000));
    expect((await driverAlertsService.onNewMessage(message())).skippedReason).toBe("RECENTLY_ALERTED");
    expect(m.sendDriverAlertEmail).not.toHaveBeenCalled();
  });

  it("keeps the email when the text fails, and the other way round", async () => {
    m.send.mockRejectedValue(new Error("twilio down"));
    expect(await driverAlertsService.onNewMessage(message())).toEqual({ sms: false, email: true });
    m.send.mockResolvedValue({ sent: true });
    m.sendDriverAlertEmail.mockRejectedValue(new Error("resend down"));
    expect(await driverAlertsService.onNewMessage(message())).toEqual({ sms: true, email: false });
  });
});

describe("driverAlertsService.onOfferAccepted", () => {
  it("emails and texts the winner a link to the job", async () => {
    await driverAlertsService.onOfferAccepted({ carrierUserId: "driver-1", jobTitle: "Armoire", listingId: "job-1" });
    expect(m.send).toHaveBeenCalledWith("06 12 34 56 78", expect.stringContaining("/listing/job-1"));
    expect(m.sendDriverAlertEmail).toHaveBeenCalledWith(
      "paul@example.com",
      expect.objectContaining({ kind: "accepted", url: expect.stringContaining("/listing/job-1") })
    );
  });
});

describe("driverAlertsService.onCounterOffer", () => {
  const counter = { carrierUserId: "driver-1", jobTitle: "Armoire", listingId: "job-1", priceCents: 16_000 };

  it("emails the driver the proposed price and a link to the job, and texts once Twilio exists", async () => {
    const result = await driverAlertsService.onCounterOffer(counter);

    expect(result).toEqual({ sms: false, email: true });
    expect(m.sendDriverAlertEmail).toHaveBeenCalledWith(
      "paul@example.com",
      expect.objectContaining({
        kind: "counter",
        jobTitle: "Armoire",
        amountLabel: "160,00 €",
        url: expect.stringMatching(/\/listing\/job-1$/),
      })
    );
    const [phone, text] = m.send.mock.calls[0];
    expect(phone).toBe("06 12 34 56 78");
    expect(text).toContain("160,00 €");
    expect(text).toContain("« Armoire »");
    expect(text).not.toMatch(/[\u00a0\u202f]/);
  });

  it("alerts nobody who is not a driver", async () => {
    m.getByUserId.mockResolvedValue(undefined);
    expect((await driverAlertsService.onCounterOffer(counter)).skippedReason).toBe("NOT_A_DRIVER");
    expect(m.sendDriverAlertEmail).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });

  it("keeps the email when the text fails", async () => {
    m.send.mockRejectedValue(new Error("twilio down"));
    expect(await driverAlertsService.onCounterOffer(counter)).toEqual({ sms: false, email: true });
  });
});

describe("onNewJob", () => {
  const listing = {
    id: "job-1",
    shipperId: "requester-1",
    title: "Armoire",
    pickupCity: "Lyon",
    dropoffCity: "Paris",
  } as never;

  beforeEach(() => {
    m.createNotification.mockResolvedValue({});
    m.listAvailableUserIds.mockResolvedValue(["d1", "d2", "requester-1", "d3"]);
  });

  it("notifies every available driver, with a link that opens the job", async () => {
    const sent = await driverAlertsService.onNewJob(listing, ["d3"]);

    expect(sent).toBe(2);
    expect(m.createNotification).toHaveBeenCalledTimes(2);
    expect(m.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "d1",
        type: "new_job",
        linkUrl: "/listing/job-1",
        message: expect.stringContaining("Lyon → Paris"),
        data: { listingId: "job-1", linkUrl: "/listing/job-1" },
      })
    );
  });

  it("skips the requester and drivers the route match already told", async () => {
    await driverAlertsService.onNewJob(listing, ["d3"]);

    const told = m.createNotification.mock.calls.map(([n]) => n.userId);
    expect(told).toEqual(["d1", "d2"]);
  });

  it("does not let one failed notification stop the rest", async () => {
    m.createNotification.mockRejectedValueOnce(new Error("db down"));

    await expect(driverAlertsService.onNewJob(listing)).resolves.toBe(2);
  });

  it("sends nothing when no driver is available", async () => {
    m.listAvailableUserIds.mockResolvedValue([]);

    await expect(driverAlertsService.onNewJob(listing)).resolves.toBe(0);
    expect(m.createNotification).not.toHaveBeenCalled();
  });
});
