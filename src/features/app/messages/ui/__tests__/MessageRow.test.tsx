import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import type { Message } from "../../types";
import { MessageRow } from "../MessageRow";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const base: Message = {
  id: "c1",
  name: "Nicolas Martin",
  initials: "NM",
  listing: "Canapé",
  snippet: "Bonjour, je passe demain",
  timestamp: "Hier",
  unread: false,
  route: "Paris → Lyon",
  dates: "20 nov. – 22 nov.",
};

const renderRow = (message: Partial<Message> = {}) =>
  render(
    <NextIntlClientProvider locale="fr" messages={fr}>
      <MessageRow message={{ ...base, ...message }} />
    </NextIntlClientProvider>
  );

/** client feedback 2026-11-19, #32 */
describe("MessageRow", () => {
  it("shows two-letter initials and keeps the full name line", () => {
    renderRow();

    expect(screen.getByText("NM")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nicolas Martin" })).toBeInTheDocument();
  });

  it("names the person by their pseudo and keeps the real initials", () => {
    // What `useMessages` hands over for someone with a pseudo: « @pseudo » as
    // the name, the two letters still from the first and last name.
    renderRow({ name: "@Nico-Trans", initials: "NM" });

    expect(screen.getByRole("heading", { name: "@Nico-Trans" })).toBeInTheDocument();
    expect(screen.queryByText("Nicolas Martin")).not.toBeInTheDocument();
    expect(screen.getByText("NM")).toBeInTheDocument();
    // No fourth line for it: the pseudo takes the name's place.
    const content = screen.getByRole("heading", { name: "@Nico-Trans" }).closest("div.flex-1");
    expect(content?.children).toHaveLength(3);
  });

  // 2.111.0 review R1-5: on a phone the list is edge-to-edge rows (RowList), so
  // the line under a conversation is the row's own divider. A second `border-b`
  // inside would draw two lines under every conversation.
  it("draws one divider, on the item itself", () => {
    const { container } = renderRow();

    const withBorder = container.querySelectorAll(".border-b");
    expect(withBorder).toHaveLength(1);
    expect(withBorder[0]).toBe(container.firstElementChild);
  });

  it("derives initials from the name when none were given", () => {
    renderRow({ initials: undefined, name: "Ana Silva" });

    expect(screen.getByText("AS")).toBeInTheDocument();
  });

  it("puts the date on the name line and the last message on the job line", () => {
    renderRow();

    const name = screen.getByRole("heading", { name: "Nicolas Martin" });
    expect(name.parentElement?.parentElement).toHaveTextContent("Hier");
    expect(screen.getByTestId("row-snippet").parentElement).toHaveTextContent("Canapé");
    expect(screen.getByText("Paris → Lyon · 20 nov. – 22 nov.")).toBeInTheDocument();
  });

  it("is three lines at most with a job, and styles an unread snippet", () => {
    renderRow({ unread: true });

    expect(screen.getByTestId("row-snippet")).toHaveClass("font-semibold");
    const content = screen.getByRole("heading", { name: "Nicolas Martin" }).closest("div.flex-1");
    expect(content?.children).toHaveLength(3);
  });

  /** B7: a selection left elsewhere on the page swallowed every tap. */
  it("opens the conversation even while text is selected somewhere else", () => {
    push.mockClear();
    const outside = document.createElement("p");
    outside.textContent = "du texte ailleurs";
    document.body.appendChild(outside);
    const range = document.createRange();
    range.selectNodeContents(outside);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);

    renderRow();
    fireEvent.click(screen.getByRole("heading", { name: "Nicolas Martin" }));

    expect(push).toHaveBeenCalledWith("/messages/c1");
    window.getSelection()?.removeAllRanges();
    outside.remove();
  });
});
