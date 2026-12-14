import type { ShipmentStatus } from "../api/deliveries.api";
import type { DeliveryTab } from "../types";

/**
 * The status categories the client asked for on his deliveries list
 * (U7, answered 13 Dec: « mes transports et mes livraisons »): where a run
 * stands, in his words — being prepared, pickup done, on the way, delivered.
 * Held in the page, not the URL: it narrows a list already on screen.
 */
export const STAGES = [
  "all",
  "preparing",
  "pickedUp",
  "inTransit",
  "delivered",
  "cancelled",
] as const;

export type Stage = (typeof STAGES)[number];

const STAGE_STATUSES: Record<Exclude<Stage, "all">, readonly ShipmentStatus[]> = {
  preparing: ["PENDING", "ASSIGNED"],
  pickedUp: ["PICKED_UP"],
  inTransit: ["IN_TRANSIT"],
  delivered: ["DELIVERED"],
  cancelled: ["CANCELLED"],
};

/** The stages worth offering on a tab; « all » is always first. */
export function stagesFor(tab: DeliveryTab): Stage[] {
  if (tab === "active") return ["all", "preparing", "pickedUp", "inTransit"];
  if (tab === "past") return ["all", "delivered", "cancelled"];
  return [];
}

export function matchesStage(status: ShipmentStatus, stage: Stage): boolean {
  return stage === "all" || STAGE_STATUSES[stage].includes(status);
}
