import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { toDayString } from "@/lib/availability-window";
import { ThreadOfferSlotField } from "../ThreadOfferSlotField";

/**
 * A chat offer for today kept « Matin » selected in the afternoon and was then
 * refused whole with `SLOT_IN_PAST` (client_answers_2026_12_13_spec.md §2.4).
 * The field now closes a period that is over and moves the choice itself.
 */
describe("ThreadOfferSlotField, today in the afternoon", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2030, 0, 2, 15, 0));
  });
  afterEach(() => vi.useRealTimers());

  const renderField = (onSlotChange = vi.fn()) => {
    render(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <ThreadOfferSlotField
          day={toDayString(new Date(2030, 0, 2))}
          onDayChange={vi.fn()}
          slot="morning"
          onSlotChange={onSlotChange}
          deliveryLeadDays={0}
          onDeliveryLeadChange={vi.fn()}
        />
      </NextIntlClientProvider>
    );
    return onSlotChange;
  };

  it("closes the morning and moves the choice to a period still ahead", () => {
    const onSlotChange = renderField();
    const slots = fr.listing.bid.slots.slot;

    expect(screen.getByRole("radio", { name: slots.morning })).toBeDisabled();
    expect(screen.getByRole("radio", { name: slots.evening })).toBeEnabled();
    expect(onSlotChange).toHaveBeenCalledTimes(1);
    expect(["afternoon", "evening"]).toContain(onSlotChange.mock.calls[0][0]);
  });
});
