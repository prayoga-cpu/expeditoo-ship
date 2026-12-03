import Link from "next/link";
import { MapPin, Clock, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/currency";
import { ListingReference } from "@/features/app/listing/ui/ListingReference";
import { ShipmentStatusBadge } from "./ShipmentStatusBadge";
import type { DeliverySummaryView } from "../types";

/**
 * One shipment in the tracking list. Pure presentation - the view model is
 * built by useDeliveries.
 */
export function DeliveryCard({ delivery }: { delivery: DeliverySummaryView }) {
  return (
    <Link href={`/deliveries/${delivery.id}`} className="block">
      <Card className="group cursor-pointer gap-2 p-3 transition-colors hover:border-primary/40 sm:gap-6 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-primary sm:text-lg">
              {delivery.title}
            </h3>
            {delivery.reference !== null && (
              <ListingReference reference={delivery.reference} />
            )}
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">
                {delivery.pickupTown} → {delivery.dropoffTown}
              </span>
            </p>
          </div>

          {delivery.priceCents !== undefined && (
            <p className="shrink-0 font-mono text-base font-semibold sm:text-lg">
              {formatCurrency(delivery.priceCents)}
            </p>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 sm:mt-4">
          <ShipmentStatusBadge status={delivery.status} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {delivery.counterpartName}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {delivery.dateLabel}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
