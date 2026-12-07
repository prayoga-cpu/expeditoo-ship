import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Shipment } from "@/features/app/deliveries/api";

/**
 * Client feedback of December: X5 — « Terminés » listed the requester's own
 * cancelled requests; T18 — accepted jobs were not in pickup order.
 */

const m = vi.hoisted(() => ({
  list: vi.fn(),
  earnings: vi.fn(),
  auth: { user: { id: "me" } as { id: string } | null, isLoading: false },
}));

vi.mock("@/features/app/deliveries/api", () => ({ deliveriesApi: { list: m.list } }));
vi.mock("../../api/trips.api", () => ({ tripsApi: { earnings: m.earnings } }));
vi.mock("@/features/app/offers/api/offers.api", () => ({ offersApi: {} }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => m.auth }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { useActiveTrips, useCompletedTrips } from "../useCarrierTrips";

const run = (id: string, extra: Partial<Shipment> = {}) =>
  ({
    id,
    carrierId: "me",
    driverId: null,
    shipperId: "someone",
    status: "ASSIGNED",
    scheduledPickup: "2026-12-10T08:00:00.000Z",
    ...extra,
  }) as Shipment;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  vi.clearAllMocks();
  m.auth.user = { id: "me" };
  m.earnings.mockResolvedValue({ items: [], summary: null, commissionRetainsAll: false });
});

describe("useCompletedTrips", () => {
  it("keeps only the runs this user carried, not the requests they posted", async () => {
    m.list.mockResolvedValue({
      items: [
        run("mine", { status: "DELIVERED" }),
        run("as-driver", { status: "DELIVERED", carrierId: "other", driverId: "me" }),
        run("my-own-request", { status: "CANCELLED", carrierId: "other", shipperId: "me" }),
      ],
    });
    const { result } = renderHook(() => useCompletedTrips(), { wrapper });

    await waitFor(() => expect(result.current.trips).toHaveLength(2));
    expect(result.current.trips.map((t) => t.shipment.id)).toEqual(["mine", "as-driver"]);
  });

  it("lists nothing until the session says who is asking", async () => {
    m.auth.user = null;
    m.list.mockResolvedValue({ items: [run("mine", { status: "DELIVERED" })] });
    const { result } = renderHook(() => useCompletedTrips(), { wrapper });

    await waitFor(() => expect(m.list).toHaveBeenCalled());
    expect(result.current.trips).toEqual([]);
  });
});

describe("useActiveTrips", () => {
  it("puts the soonest pickup first, and runs with no date last", async () => {
    m.list.mockResolvedValue({
      items: [
        run("later", { scheduledPickup: "2026-12-20T08:00:00.000Z" }),
        run("undated", { scheduledPickup: null }),
        run("soon", { scheduledPickup: "2026-12-08T08:00:00.000Z" }),
        run("not-mine", { carrierId: "other", scheduledPickup: "2026-12-01T08:00:00.000Z" }),
        run("soon-too", { scheduledPickup: "2026-12-08T08:00:00.000Z" }),
      ],
    });
    const { result } = renderHook(() => useActiveTrips(), { wrapper });

    await waitFor(() => expect(result.current.trips.length).toBeGreaterThan(0));
    // `soon` and `soon-too` tie: the API's order is kept.
    expect(result.current.trips.map((t) => t.id)).toEqual([
      "soon",
      "soon-too",
      "later",
      "undated",
    ]);
  });
});
