import { beforeEach, describe, expect, it, vi } from "vitest";

// guest_request_spec.md §1 — the public form: a visitor gets it, someone
// signed in is sent to `/create` with what they came with.

const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
const getSession = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: (...a: unknown[]) => getSession(...a) } },
}));
vi.mock("@/features/app/create/ui/RequestForms", () => ({ GuestRequestForm: () => null }));
vi.mock("@/features/app/create/ui/GuestRequestFrame", () => ({ GuestRequestFrame: () => null }));

import GuestRequestPage from "../page";
import { GuestRequestForm } from "@/features/app/create/ui/RequestForms";

beforeEach(() => {
  redirect.mockClear();
  getSession.mockResolvedValue(null);
});

describe("/demande", () => {
  it("renders the guest form with the checked values", async () => {
    const page = await GuestRequestPage({
      searchParams: Promise.resolve({ type: "moving", to: "Lyon", size: "xl", from: "<b>" }),
    });

    expect(redirect).not.toHaveBeenCalled();
    const form = page.props.children;
    expect(form.type).toBe(GuestRequestForm);
    expect(form.props).toEqual({ kind: "moving", prefill: { to: "Lyon", size: "xl" } });
  });

  it("sends someone signed in to the app's form, values kept", async () => {
    getSession.mockResolvedValue({ user: { id: "u1" } });

    await expect(
      GuestRequestPage({ searchParams: Promise.resolve({ title: "Piano", weight: "upTo30" }) })
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/create?title=Piano&weight=upTo30");
  });
});
