import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";

/**
 * Client feedback of December, X6: « En cours » filtered on `in_progress`, a
 * status nothing writes, so it always answered « nothing ». The filter no
 * longer offers it; the status still reads « En cours » on an old row.
 */

// jsdom lacks what Radix's select reaches for.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("../../hooks/useMyRequests", () => ({
  useMyRequests: () => ({ data: [], isLoading: false, isError: false }),
}));

import { MyRequestsPanel, REQUEST_FILTER_STATUSES } from "../MyRequestsPanel";

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );

describe("« Mes demandes » status filter", () => {
  it("does not offer the status nothing writes, and keeps every other", () => {
    expect(REQUEST_FILTER_STATUSES).not.toContain("in_progress");
    expect(REQUEST_FILTER_STATUSES).toEqual([
      "draft",
      "scheduled",
      "open",
      "awarded",
      "completed",
      "cancelled",
      "expired",
    ]);
  });

  it("lists those options in the open menu, with no « En cours »", () => {
    wrap(<MyRequestsPanel />);
    fireEvent.click(screen.getByRole("combobox"));

    expect(screen.getByRole("option", { name: fr.myJobs.status.awarded })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: fr.myJobs.status.completed })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: fr.myJobs.status.in_progress })).toBeNull();
  });
});
