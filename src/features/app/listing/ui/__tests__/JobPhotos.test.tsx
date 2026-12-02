import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import fr from "../../../../../../messages/fr.json";
import { JobPhotos } from "../JobPhotos";

const PHOTOS = [
  { id: "p1", url: "https://img.test/1.jpg" },
  { id: "p2", url: "https://img.test/2.jpg" },
];

const show = (photos = PHOTOS) =>
  render(
    <NextIntlClientProvider locale="fr" messages={fr}>
      <JobPhotos photos={photos} />
    </NextIntlClientProvider>
  );

// 2.101.0 (client, 1 Dec): « Impossible de cliquer sur la photo pour zoomer ».
// The job page drew no photos at all.
describe("JobPhotos", () => {
  it("draws nothing for a request with no photo", () => {
    const { container } = show([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens a photo full size when its thumbnail is pressed", () => {
    show();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Agrandir la photo 2 sur 2" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(screen.getByAltText("Photo 2 de la demande").getAttribute("src")).toBe(PHOTOS[1].url);
  });

  it("steps to the next photo, wrapping round", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Agrandir la photo 2 sur 2" }));

    fireEvent.click(screen.getByRole("button", { name: "Suivante" }));

    expect(screen.getByAltText("Photo 1 de la demande").getAttribute("src")).toBe(PHOTOS[0].url);
  });

  it("offers no arrows for a single photo", () => {
    show([PHOTOS[0]]);
    fireEvent.click(screen.getByRole("button", { name: "Agrandir la photo 1 sur 1" }));

    expect(screen.queryByRole("button", { name: "Suivante" })).toBeNull();
  });
});
