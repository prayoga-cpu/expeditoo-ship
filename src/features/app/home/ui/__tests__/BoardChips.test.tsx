import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { DEFAULT_JOB_FILTERS, type JobFilters } from "../../types";
import { activeChip, BoardChips, patchForChip } from "../BoardChips";

/** V22, docs/specs/board_chips_spec.md. */
const HERE = fr.jobBoard.route.myPosition;
const near: JobFilters = {
  ...DEFAULT_JOB_FILTERS,
  from: { label: HERE, lat: 44.84, lng: -0.58 },
  radiusKm: 50,
};

function show(filters: JobFilters, canBid = true) {
  const onChange = vi.fn();
  const onPlaceChanged = vi.fn();
  render(
    <NextIntlClientProvider locale="fr" messages={fr}>
      <BoardChips filters={filters} canBid={canBid} onChange={onChange} onPlaceChanged={onPlaceChanged} />
    </NextIntlClientProvider>
  );
  return { onChange, onPlaceChanged };
}

describe("the board chips", () => {
  it("reads one chip from the filters, in the order shown", () => {
    expect(activeChip(DEFAULT_JOB_FILTERS, HERE)).toBe("all");
    expect(activeChip({ ...DEFAULT_JOB_FILTERS, mine: true }, HERE)).toBe("mine");
    expect(activeChip({ ...DEFAULT_JOB_FILTERS, urgent: true }, HERE)).toBe("urgent");
    expect(activeChip({ ...DEFAULT_JOB_FILTERS, instant: true }, HERE)).toBe("instant");
    expect(activeChip(near, HERE)).toBe("near");
  });

  it("does not take a typed departure for « Autour de moi »", () => {
    const typed = { ...near, from: { label: "Bordeaux", lat: 44.84, lng: -0.58 } };
    expect(activeChip(typed, HERE)).toBe("all");
  });

  it("picking one clears the others, and a position when leaving « Autour de moi »", () => {
    expect(patchForChip("urgent", { ...DEFAULT_JOB_FILTERS, mine: true })).toMatchObject({
      mine: false,
      urgent: true,
      instant: false,
    });
    expect(patchForChip("all", near)).toMatchObject({ from: null, radiusKm: null });
  });

  it("lists « Mes trajets » only to someone who may bid", () => {
    show(DEFAULT_JOB_FILTERS, false);
    expect(screen.queryByRole("button", { name: "Mes trajets" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voir tout" })).toHaveAttribute("aria-pressed", "true");
  });

  it("sends « Urgentes » up as the only chip on", () => {
    const { onChange } = show(DEFAULT_JOB_FILTERS);
    fireEvent.click(screen.getByRole("button", { name: "Urgentes" }));
    expect(onChange).toHaveBeenCalledWith({ mine: false, urgent: true, instant: false });
  });
});
