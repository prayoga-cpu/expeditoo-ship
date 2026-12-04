import { fireEvent, render, screen } from "@testing-library/react";
import { Bell } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { NotificationItem, UNREAD_DOT_CLASS } from "../NotificationItem";

/**
 * mobile_density_spec.md §9.7. The dismiss button was `opacity-0` until the
 * row was hovered or the button focused, so a phone, which has no hover, never
 * showed it. Jsdom has no layout, so this pins the classes: the desktop pair
 * (hidden, shown on hover) is kept, and a phone or a coarse pointer gets it
 * visible and muted with a 32px target.
 */

vi.mock("next-intl", () => ({
  useTranslations: () => Object.assign((key: string) => key, { has: () => true }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const renderItem = (onDismiss = vi.fn()) => {
  render(
    <NotificationItem
      id="n1"
      type="message"
      title="Nouveau message"
      description="Bonjour"
      timestamp="il y a 5 minutes"
      read={false}
      icon={Bell}
      onDismiss={onDismiss}
    />
  );
  return screen.getByRole("button", { name: "dismiss" });
};

describe("NotificationItem dismiss button", () => {
  it("keeps the hover reveal for a mouse", () => {
    const button = renderItem();

    expect(button).toHaveClass("opacity-0", "group-hover:opacity-100", "focus-visible:opacity-100");
  });

  it.each(["max-sm:", "pointer-coarse:"])("is shown, muted and 32px on %s", (variant) => {
    const button = renderItem();

    for (const utility of ["opacity-100", "size-8", "text-muted-foreground"]) {
      expect(button).toHaveClass(`${variant}${utility}`);
    }
    // The target grows by negative margins, so the row keeps its height.
    expect(button).toHaveClass(`${variant}-my-1.5`);
  });

  it("dismisses without opening the notification", () => {
    const onDismiss = vi.fn();
    const button = renderItem(onDismiss);

    fireEvent.click(button);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  // The cross is 32px at the row's top-right on a phone and on a touch screen;
  // the 8px unread dot used to sit under it and took the taps (review round 2).
  it("moves the unread dot off the cross and never lets it take a tap", () => {
    renderItem();

    expect(UNREAD_DOT_CLASS).toContain("pointer-events-none");
    // A mouse keeps the corner it always had.
    expect(UNREAD_DOT_CLASS).toContain("sm:right-4");
    for (const variant of ["max-sm:", "sm:pointer-coarse:"]) {
      expect(UNREAD_DOT_CLASS).toMatch(new RegExp(`${variant}right-auto`));
    }
  });
});
