import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import fr from "../../../../../../messages/fr.json";
import { DetailsToggle, Folded, useDetails } from "../MoreDetails";

/**
 * The step's one fold (create_redesign_spec.md §3.2): closed on a phone until
 * asked for, and never closed over an answer or an error.
 */
function Step({ held }: { held: boolean }) {
  const details = useDetails(held);
  return (
    <NextIntlClientProvider locale="fr" messages={fr}>
      <Folded details={details}>
        <label htmlFor="note">Consignes</label>
        <input id="note" />
      </Folded>
      <DetailsToggle details={details} hint="Consignes d'accès" />
    </NextIntlClientProvider>
  );
}

const fold = () => screen.getByLabelText("Consignes").parentElement!;

describe("MoreDetails", () => {
  it("folds its fields on a phone until the button is pressed", () => {
    render(<Step held={false} />);
    const button = screen.getByRole("button", { name: /Plus de détails/ });

    // Folded below `sm` only: the field stays in the form, and on a desktop.
    expect(fold()).toHaveClass("max-sm:hidden");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveTextContent("Consignes d'accès");

    fireEvent.click(button);
    expect(fold()).not.toHaveClass("max-sm:hidden");
    expect(screen.getByRole("button", { name: "Moins de détails" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("is open without a tap when a folded field holds an answer or an error", () => {
    render(<Step held />);
    expect(fold()).not.toHaveClass("max-sm:hidden");
    expect(screen.getByRole("button", { name: "Moins de détails" })).toBeInTheDocument();
  });

  it("is a phone control: the button is not shown from sm", () => {
    render(<Step held={false} />);
    expect(screen.getByRole("button", { name: /Plus de détails/ })).toHaveClass("sm:hidden");
  });
});
