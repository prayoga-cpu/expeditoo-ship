"use client";

import { use } from "react";
import { CarrierProfile } from "@/features/app/profile/ui/CarrierProfile";

/**
 * A carrier's reviews, opened from their offer (U9,
 * docs/specs/carrier_reviews_page_spec.md). Orchestration only.
 */
export default function CarrierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <CarrierProfile carrierId={id} />;
}
