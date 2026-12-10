import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

/**
 * Feedback #ZFTICMKE (urgent, 6 Dec 2026): « Je ne peux pas valider ma course ».
 * « Mes trajets → En cours » and the home « Ouvrir la course » both open this
 * page, and the controls that move a run (start, photo, delivered) lived only
 * under /driver/shipments, which nothing in a carrier's navigation linked to.
 * What is pinned: the run's own carrier gets the controls while the run is
 * live, and nobody else does.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock("@/lib/hooks/useDateLocale", () => ({ useDateLocale: () => undefined }));

// Everything on the page that is not under test.
vi.mock("@/features/app/driver/ui/ShipmentActions", () => ({
  ShipmentActions: ({ shipment }: { shipment: { id: string } }) => (
    <div data-testid="run-controls">{shipment.id}</div>
  ),
}));
vi.mock("@/features/app/incidents/ui", () => ({ ShipmentIncidentsSection: () => null }));
vi.mock("../CounterpartPhone", () => ({ CounterpartPhone: () => null }));
vi.mock("@/features/app/favourites/ui/FavouriteToggle", () => ({ FavouriteToggle: () => null }));
vi.mock("@/features/app/common/ui/StopTransportDialog", () => ({
  StopTransportDialog: () => null,
}));
vi.mock("@/features/app/common/ui/CreateReviewModal", () => ({
  CreateReviewModal: () => null,
}));
vi.mock("@/features/app/common/ui/ShipmentPhotoGallery", () => ({
  ShipmentPhotoGallery: () => null,
}));
vi.mock("@/features/app/common/hooks/useCanReview", () => ({
  useCanReview: () => ({ canReview: false }),
}));
vi.mock("@/features/app/common/hooks/useShipmentPhotos", () => ({
  useShipmentPhotos: () => ({ pickup: [], delivery: [], isError: false, refetch: vi.fn() }),
}));
vi.mock("../../hooks/useDeliveryDetail", () => ({
  useShipmentAttestations: () => ({ milestones: [], confirm: vi.fn(), pendingMilestone: null }),
}));
vi.mock("../Timeline", () => ({ Timeline: () => null }));
vi.mock("@/components/ui/lottie-loader", () => ({ LottieLoader: () => null }));

import { DeliveryDetail } from "../DeliveryDetail";
import type { DeliveryDetailView } from "../../types";

function delivery(over: Partial<DeliveryDetailView>): DeliveryDetailView {
  return {
    id: "run-1",
    listingId: "l1",
    title: "chaise",
    reference: 100025,
    status: "PENDING",
    role: "carrier",
    pickupAddress: "92 avenue Paul Valéry, 92160 Antony",
    pickupStop: { note: null, contactName: null, contactPhone: null },
    dropoffStop: { note: null, contactName: null, contactPhone: null },
    dropoffAddress: "1 bis avenue Marcel Ramolfo Garnier, 91300 Massy",
    scheduledPickup: null,
    scheduledDelivery: null,
    deliveredAt: null,
    cancellationReason: null,
    cancelledBySide: null,
    cancellationCategory: null,
    carrier: { id: "c", name: "Evan", image: null },
    driver: null,
    shipper: { id: "s", name: "Nicolas", image: null },
    counterpart: { id: "s", name: "Nicolas", image: null },
    timeline: [],
    canCancel: false,
    ...over,
  };
}

const controls = () => screen.queryByTestId("run-controls");

describe("DeliveryDetail — who may run the delivery", () => {
  it.each(["PENDING", "ASSIGNED", "PICKED_UP", "IN_TRANSIT"] as const)(
    "gives the run's carrier the controls while it is %s",
    (status) => {
      render(<DeliveryDetail delivery={delivery({ status })} />);
      expect(controls()).toHaveTextContent("run-1");
    }
  );

  it("gives an assigned driver the same controls", () => {
    render(<DeliveryDetail delivery={delivery({ role: "driver", status: "ASSIGNED" })} />);
    expect(controls()).toBeInTheDocument();
  });

  it.each(["DELIVERED", "CANCELLED"] as const)(
    "shows none once the run is %s",
    (status) => {
      render(<DeliveryDetail delivery={delivery({ status })} />);
      expect(controls()).not.toBeInTheDocument();
    }
  );

  it("never gives the client the controls", () => {
    render(<DeliveryDetail delivery={delivery({ role: "shipper", status: "PENDING" })} />);
    expect(controls()).not.toBeInTheDocument();
  });

  it("shows nothing to staff looking on without being a party", () => {
    render(<DeliveryDetail delivery={delivery({ role: null, status: "PENDING" })} />);
    expect(controls()).not.toBeInTheDocument();
  });
});

// T11: the requester's note and contact were shown only to an in-house driver.
describe("DeliveryDetail — what the requester wrote for whoever turns up", () => {
  it("shows the access note and the on-site contact of a stop", () => {
    render(
      <DeliveryDetail
        delivery={delivery({
          role: "carrier",
          pickupStop: {
            note: "Code portail 1234, sonner chez Martin",
            contactName: "Claire Martin",
            contactPhone: "06 12 34 56 78",
          },
        })}
       
      />
    );

    expect(screen.getByText("Code portail 1234, sonner chez Martin")).toBeInTheDocument();
    expect(screen.getByText(/Claire Martin/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "06 12 34 56 78" })).toHaveAttribute(
      "href",
      "tel:0612345678"
    );
  });

  it("adds nothing to a stop with neither", () => {
    render(<DeliveryDetail delivery={delivery({ role: "carrier" })} />);

    expect(screen.queryByText("deliveries.details.accessNote")).toBeNull();
    expect(screen.queryByText("deliveries.details.onSiteContact")).toBeNull();
  });
});
