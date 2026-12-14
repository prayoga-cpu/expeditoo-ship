import { CarrierSearchScreen } from "@/features/app/carrier-search/ui/CarrierSearchScreen";

/**
 * « Trouver un transporteur » — a signed-in search by two towns and a day
 * (V21, docs/specs/carrier_search_spec.md). `/carriers/[id]` stays a driver's
 * reviews page.
 */
export default function CarrierSearchPage() {
  return <CarrierSearchScreen />;
}
