import * as React from "react";
import { Slot } from "@radix-ui/react-slot";

/**
 * A list of repeated items — jobs, offers, requests, deliveries, trips,
 * notifications, conversations — that a phone shows as edge-to-edge rows
 * (mobile_density_spec.md §9.5).
 *
 * It adds no class of its own: the caller's classes are the list from `sm`
 * up, exactly as they were. Below `sm`, `globals.css` (`[data-slot="row-list"]`)
 * takes the list through the shells' 8 px gutter to both edges of the screen
 * and turns each item into a row — no radius, no side borders, no shadow, no
 * gap, a 1 px line under it — while the item keeps its own 12 px padding, so
 * its text sits 12 px from the edge, as Instagram's does.
 *
 * Put it on the stack itself, in the page's own flow: never inside a card, a
 * dialog or a form, whose padding the bleed would cut through. Those, the
 * dashboard's widgets and a grid of tiles meant as tiles stay cards. An item
 * is either the row itself or a link / div around one card, which then is
 * the row. A highlighted item sets `data-accent` on that row: on a phone its
 * border colour becomes a 3 px bar on its left, in place of a ring.
 */
function RowList({
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return <Comp data-slot="row-list" {...props} />;
}

export { RowList };
