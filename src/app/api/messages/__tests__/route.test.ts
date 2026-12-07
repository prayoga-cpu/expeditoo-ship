import { describe, it, expect, vi, beforeEach } from "vitest";

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { messagesService } from "@/server/services/messages.service";

/**
 * POST /api/messages: holding a conversation id is not a seat in it. The
 * service refuses; the route must say 403 / 404, not a bare 500.
 */
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/server/services/messages.service", () => {
  class MessageError extends Error {
    constructor(
      readonly code: string,
      message: string,
      readonly status: number
    ) {
      super(message);
    }
  }
  return { MessageError, messagesService: { sendMessage: vi.fn() } };
});
vi.mock("next/headers", () => ({ headers: () => Promise.resolve(new Headers()) }));

const getSession = vi.mocked(auth.api.getSession);
const sendMessage = vi.mocked(messagesService.sendMessage);

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/messages", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getSession.mockResolvedValue({ user: { id: "u1", name: "U", image: null } } as never);
});

describe("POST /api/messages", () => {
  it("refuses a caller with no session", async () => {
    getSession.mockResolvedValue(null as never);
    expect((await post({ conversationId: "c", content: "Hi" })).status).toBe(401);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("answers the service's refusal with its own status and code", async () => {
    const { MessageError } = await import("@/server/services/messages.service");
    sendMessage.mockRejectedValueOnce(new MessageError("FORBIDDEN", "Not authorized to post in this conversation", 403));
    const res = await post({ conversationId: "c", content: "Hi" });
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("FORBIDDEN");

    sendMessage.mockRejectedValueOnce(new MessageError("CONVERSATION_NOT_FOUND", "Conversation not found", 404));
    expect((await post({ conversationId: "nope", content: "Hi" })).status).toBe(404);
  });

  it("posts for a participant", async () => {
    sendMessage.mockResolvedValueOnce({ message: { id: "m1" }, conversationId: "c" } as never);
    const res = await post({ conversationId: "c", content: "Hi" });
    expect(res.status).toBe(200);
    expect(sendMessage).toHaveBeenCalledWith("u1", expect.objectContaining({ conversationId: "c" }), {
      name: "U",
      image: null,
    });
  });

  it("still answers 400 for an invalid body", async () => {
    expect((await post({ content: "Hi" })).status).toBe(400);
  });
});
