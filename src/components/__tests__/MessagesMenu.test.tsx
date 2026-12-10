import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../messages/fr.json";

/** Portal row U2: the envelope beside the bell. */

const unread = vi.hoisted(() => ({ unreadCount: 0 }));
vi.mock("@/features/app/messages/hooks", () => ({
  useUnreadMessages: () => ({ unreadCount: unread.unreadCount, isLoading: false }),
}));

import { MessagesMenu } from "../MessagesMenu";

const show = (props: Parameters<typeof MessagesMenu>[0]) =>
  render(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
      <MessagesMenu {...props} />
    </NextIntlClientProvider>
  );

beforeEach(() => {
  unread.unreadCount = 0;
});

describe("MessagesMenu", () => {
  it("shows no badge with nothing unread", () => {
    show({ href: "/messages" });

    expect(screen.getByRole("button", { name: fr.messages.menu.label })).toBeInTheDocument();
    expect(screen.queryByLabelText(/non lu/)).toBeNull();
  });

  it("counts unread messages, capped at 9+", () => {
    unread.unreadCount = 12;
    show({ href: "/messages" });

    expect(screen.getByLabelText("12 messages non lus")).toHaveTextContent("9+");
  });

  it("is a plain link where the inbox has no filters", () => {
    unread.unreadCount = 1;
    show({ href: "/admin/support", withFilters: false });

    expect(screen.getByRole("link", { name: /Messages/ })).toHaveAttribute("href", "/admin/support");
    expect(screen.getByLabelText("1 message non lu")).toBeInTheDocument();
  });

  it("stays out of the phone header, where the bottom bar already counts messages", () => {
    show({ href: "/messages" });

    const classes = screen.getByRole("button", { name: fr.messages.menu.label }).className.split(/\s+/);
    expect(classes).toEqual(expect.arrayContaining(["hidden", "md:inline-flex"]));
  });
});
