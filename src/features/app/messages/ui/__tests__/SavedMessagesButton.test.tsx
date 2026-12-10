import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

/** saved_messages_spec.md §6: a tap fills the box and never sends. */

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

const api = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("../../api/saved-messages.api", () => ({ savedMessagesApi: api }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { SavedMessagesButton } from "../SavedMessagesButton";

const S = fr.messages.saved;

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

const open = () => fireEvent.click(screen.getByRole("button", { name: S.button }));

beforeEach(() => {
  vi.clearAllMocks();
  api.list.mockResolvedValue([{ id: "m1", body: "Bonjour, êtes-vous disponible ?" }]);
  api.create.mockResolvedValue({ id: "m2", body: "x" });
  api.update.mockResolvedValue({ id: "m1", body: "x" });
  api.remove.mockResolvedValue({ id: "m1" });
});

describe("SavedMessagesButton", () => {
  it("reads nothing until the list is opened", () => {
    wrap(<SavedMessagesButton draft="" onPick={vi.fn()} />);
    expect(api.list).not.toHaveBeenCalled();
  });

  it("puts the tapped message in the box, and that is all it does", async () => {
    const onPick = vi.fn();
    wrap(<SavedMessagesButton draft="" onPick={onPick} />);
    open();

    fireEvent.click(await screen.findByRole("button", { name: "Bonjour, êtes-vous disponible ?" }));

    expect(onPick).toHaveBeenCalledWith("Bonjour, êtes-vous disponible ?");
    expect(api.create).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText(S.title)).toBeNull());
  });

  it("saves what is in the box", async () => {
    wrap(<SavedMessagesButton draft="  Je passe demain  " onPick={vi.fn()} />);
    open();

    fireEvent.click(await screen.findByRole("button", { name: S.saveDraft }));

    await waitFor(() => expect(api.create.mock.calls[0]?.[0]).toBe("Je passe demain"));
  });

  it("does not offer to save an empty box", async () => {
    wrap(<SavedMessagesButton draft="   " onPick={vi.fn()} />);
    open();

    await screen.findByRole("button", { name: S.add });
    expect(screen.queryByRole("button", { name: S.saveDraft })).toBeNull();
  });

  it("rewrites and deletes a message", async () => {
    wrap(<SavedMessagesButton draft="" onPick={vi.fn()} />);
    open();

    fireEvent.click(await screen.findByRole("button", { name: S.edit }));
    fireEvent.change(screen.getByLabelText(S.field), { target: { value: "Bonsoir" } });
    fireEvent.click(screen.getByRole("button", { name: S.save }));
    await waitFor(() => expect(api.update.mock.calls[0]).toEqual(["m1", "Bonsoir"]));

    fireEvent.click(await screen.findByRole("button", { name: S.delete }));
    await waitFor(() => expect(api.remove.mock.calls[0]?.[0]).toBe("m1"));
  });

  it("leaves an empty list with something to press", async () => {
    api.list.mockResolvedValue([]);
    wrap(<SavedMessagesButton draft="" onPick={vi.fn()} />);
    open();

    expect(await screen.findByText(S.empty)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.add })).toBeInTheDocument();
  });

  it("offers a retry when the list cannot be read", async () => {
    api.list.mockRejectedValue(new Error("down"));
    wrap(<SavedMessagesButton draft="" onPick={vi.fn()} />);
    open();

    const retry = await screen.findByRole("button", { name: fr.common.loadError.retry });
    api.list.mockResolvedValue([]);
    fireEvent.click(retry);
    expect(await screen.findByText(S.empty)).toBeInTheDocument();
  });
});
