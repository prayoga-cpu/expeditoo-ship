import { describe, expect, it } from "vitest";
import { ok, withoutSecrets } from "@/lib/api-response";

/** stripe_connect_removed_spec.md §7 — the net under every projection. */
describe("an answer never carries a provider id or a credential", () => {
  it("drops them at any depth and keeps everything else", () => {
    const at = new Date("2026-12-13T10:00:00Z");
    const sent = withoutSecrets({
      id: "offer-1",
      createdAt: at,
      carrier: {
        id: "user-1",
        name: "Julien",
        stripeAccountId: "acct_1",
        stripeAccountStatus: "active",
        stripeCustomerId: "cus_1",
      },
      accounts: [{ providerId: "google", accessToken: "t", password: "h" }],
    });

    expect(sent).toEqual({
      id: "offer-1",
      createdAt: at,
      carrier: { id: "user-1", name: "Julien" },
      accounts: [{ providerId: "google" }],
    });
  });

  it("runs inside ok()", async () => {
    const body = await ok({ user: { id: "u", stripeCustomerId: "cus_1" } }).json();
    expect(body).toEqual({ success: true, data: { user: { id: "u" } } });
  });
});
