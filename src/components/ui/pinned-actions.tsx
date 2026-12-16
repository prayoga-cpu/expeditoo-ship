import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * A form's action row, kept at the bottom of the screen below `lg` while its
 * form is in view (client, 2026-12-15: « à laisser fixe en bas de la page »,
 * « pareil pour tous les écrans de saisie »).
 *
 * Sticky, not fixed: it scrolls with `<main>` in the app shells and with the
 * document outside them, it lets go when its form leaves the screen (so two
 * forms on one page never stack their rows), and a keyboard never lifts it
 * over the field being typed in.
 *
 *  - **Where it rests.** A sticky box is pinned to its scroller's *padded*
 *    edge. The shells pad `<main>` by `--bottom-bar-reserve` and set
 *    `--pinned-bottom: 0px`; outside a shell the row applies the reserve
 *    itself.
 *  - **It follows the bottom menu.** On a phone the menu hides on a scroll
 *    down and the reserve stays, so the row drops by `--pinned-drop` (the
 *    reserve, set by the shells with their padding) onto the screen's edge,
 *    with the safe-area inset under its buttons.
 *
 * `surface` is the ground it sits on, so the form does not show through.
 */
export const PINNED_ACTIONS =
  "max-lg:sticky max-lg:bottom-[var(--pinned-bottom,var(--bottom-bar-reserve))] max-lg:z-20 max-lg:border-t max-lg:border-border max-lg:py-2 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out max-lg:group-data-[chrome=hidden]/shell:translate-y-[var(--pinned-drop,0px)] max-lg:group-data-[chrome=hidden]/shell:pb-[calc(0.5rem_+_env(safe-area-inset-bottom,0px))]";

export function PinnedActions({
  surface = "card",
  className,
  ...props
}: ComponentProps<"div"> & { surface?: "card" | "page" }) {
  return (
    <div
      data-action-bar
      className={cn(
        PINNED_ACTIONS,
        surface === "card" ? "max-lg:bg-card" : "max-lg:bg-background",
        className
      )}
      {...props}
    />
  );
}
