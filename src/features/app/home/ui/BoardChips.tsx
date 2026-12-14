"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { useMyPosition } from "../hooks/useMyPosition";
import { DEFAULT_RADIUS_KM, type JobFilters, type PlaceValue } from "../types";

/** The five views of the board (V22, docs/specs/board_chips_spec.md). */
export type BoardChip = "all" | "mine" | "urgent" | "near" | "instant";

/**
 * Which chip the filters read as. Single choice: the first that applies, in the
 * order the chips are shown. « Autour de moi » is a departure with no arrival
 * whose label is the device's fix, so a city the driver typed is not mistaken
 * for it.
 */
export function activeChip(filters: JobFilters, myPositionLabel: string): BoardChip {
  if (filters.mine) return "mine";
  if (filters.urgent) return "urgent";
  if (filters.instant) return "instant";
  if (filters.from && !filters.to && filters.from.label === myPositionLabel) return "near";
  return "all";
}

/** What picking a chip leaves: the other three cleared, so only one is ever on. */
const CLEARED: Partial<JobFilters> = { mine: false, urgent: false, instant: false };

export function patchForChip(chip: Exclude<BoardChip, "near">, current: JobFilters): Partial<JobFilters> {
  const nearOff =
    current.from && !current.to ? { from: null, radiusKm: null, via: [] as PlaceValue[] } : {};
  switch (chip) {
    case "all":
      return { ...CLEARED, ...nearOff };
    case "mine":
      return { ...CLEARED, ...nearOff, mine: true };
    case "urgent":
      return { ...CLEARED, ...nearOff, urgent: true };
    case "instant":
      return { ...CLEARED, ...nearOff, instant: true };
  }
}

interface BoardChipsProps {
  filters: JobFilters;
  /** « Sur mes trajets » only means something to someone who may bid. */
  canBid: boolean;
  onChange: (patch: Partial<JobFilters>) => void;
  /** The search card holds a draft of the departure; it must reread it. */
  onPlaceChanged: () => void;
}

/**
 * « Voir tout · Mes trajets · Urgentes · Autour de moi · Résa instantanée »
 * (V22): one tap narrows the board, in the URL like every other filter. The row
 * scrolls sideways on a phone rather than wrapping to a second line.
 */
export function BoardChips({ filters, canBid, onChange, onPlaceChanged }: BoardChipsProps) {
  const t = useTranslations("jobBoard.chips");
  const route = useTranslations("jobBoard.route");
  const myPositionLabel = route("myPosition");
  const active = activeChip(filters, myPositionLabel);

  const { locating, locate } = useMyPosition(
    (place) => {
      onChange({ ...CLEARED, from: place, to: null, via: [], radiusKm: DEFAULT_RADIUS_KM });
      onPlaceChanged();
    },
    {
      label: myPositionLabel,
      unavailable: route("positionUnavailable"),
      denied: route("positionDenied"),
    }
  );

  const pick = (chip: BoardChip) => {
    if (chip === "near") {
      if (active === "near") {
        onChange(patchForChip("all", filters));
        onPlaceChanged();
      } else {
        locate();
      }
      return;
    }
    const wasNear = active === "near";
    onChange(patchForChip(chip, filters));
    if (wasNear) onPlaceChanged();
  };

  const chips: BoardChip[] = ["all", ...(canBid ? (["mine"] as const) : []), "urgent", "near", "instant"];

  return (
    <div role="group" aria-label={t("label")} className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 pb-1">
      {chips.map((chip) => (
        <button
          key={chip}
          type="button"
          aria-pressed={active === chip}
          disabled={chip === "near" && locating}
          onClick={() => pick(chip)}
          className={cn(
            "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-sm transition-colors",
            active === chip
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-foreground hover:bg-muted"
          )}
        >
          {t(chip)}
        </button>
      ))}
    </div>
  );
}
