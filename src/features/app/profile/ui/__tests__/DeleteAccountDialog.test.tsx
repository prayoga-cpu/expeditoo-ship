import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

/** account_deletion_spec.md §3 — the owner deletes their own account. */

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1", email: "jean@example.test" } }),
}));
const signOut = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/auth-client", () => ({ signOut }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import { DeleteAccountDialog } from "../DeleteAccountDialog";

let refuse: string | null;
const sent: { method?: string; body: unknown }[] = [];
const fetchSpy = vi.fn(async (_url: string, init?: { method?: string; body?: unknown }) => {
  sent.push({ method: init?.method, body: JSON.parse(String(init?.body ?? "{}")) });
  if (refuse) {
    return new Response(JSON.stringify({ success: false, error: { code: refuse, message: refuse } }), { status: 409 });
  }
  return new Response(JSON.stringify({ success: true, data: { deleted: true } }));
});
const assign = vi.fn();

beforeEach(() => {
  refuse = null;
  sent.length = 0;
  assign.mockClear();
  vi.stubGlobal("fetch", fetchSpy);
  Object.defineProperty(window, "location", { configurable: true, value: { assign } });
});
afterEach(() => vi.unstubAllGlobals());

function open() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="fr" messages={fr}>
        <DeleteAccountDialog />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole("button", { name: fr.settings.dangerZone.deleteAccount }));
}

const confirm = () => screen.getByTestId("delete-account-confirm");
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Saisissez jean@example.test pour confirmer"), {
    target: { value },
  });

describe("DeleteAccountDialog", () => {
  it("says what goes and what stays, and stays locked until the e-mail is typed", () => {
    open();
    expect(screen.getByText(/factures sont conservés/)).toBeTruthy();
    expect(screen.getByText("Un e-mail de confirmation vous est envoyé.")).toBeTruthy();
    expect(confirm()).toBeDisabled();

    type("someone@else.test");
    expect(confirm()).toBeDisabled();
    type("Jean@Example.test");
    expect(confirm()).not.toBeDisabled();
  });

  it("deletes, then leaves the app with a full load", async () => {
    open();
    type("jean@example.test");
    fireEvent.click(confirm());

    await waitFor(() => expect(assign).toHaveBeenCalledWith("/?account=deleted"));
    // The cached session cookie is cleared before leaving.
    expect(signOut).toHaveBeenCalled();
    expect(sent).toEqual([{ method: "DELETE", body: { confirmEmail: "jean@example.test" } }]);
  });

  it("explains a run under way and leads to it", async () => {
    refuse = "ACCOUNT_HAS_LIVE_RUNS";
    open();
    type("jean@example.test");
    fireEvent.click(confirm());

    expect(await screen.findByText(/Vous avez un transport en cours/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Voir mes transports en cours" }).getAttribute("href")).toBe(
      "/deliveries"
    );
    expect(assign).not.toHaveBeenCalled();
  });

  it("falls back to a line with the support address", async () => {
    refuse = "SOMETHING_ELSE";
    open();
    type("jean@example.test");
    fireEvent.click(confirm());
    expect(await screen.findByText(/La suppression a échoué/)).toBeTruthy();
  });
});
