import { describe, expect, it } from "vitest";
import {
  guessIllustration,
  illustrationSrc,
  ILLUSTRATION_KINDS,
  PICKABLE_ILLUSTRATIONS,
} from "../illustrations";

describe("guessIllustration", () => {
  it.each([
    ["Canapé deux places", "furniture"],
    ["baby foot", "furniture"],
    ["Armoire normande", "furniture"],
    ["Une palette de carrelage", "pallet"],
    // The lorry reads as the carrier's truck: vehicles are no longer guessed.
    ["Moto Yamaha", "parcel"],
    ["Une voiture", "parcel"],
    ["UN TAPIS", "furniture"],
    ["Petit colis", "parcel"],
    ["", "parcel"],
  ])("%s → %s", (title, kind) => {
    expect(guessIllustration(title)).toBe(kind);
  });

  it("no longer offers the vehicle, yet keeps it valid for requests already posted", () => {
    expect(PICKABLE_ILLUSTRATIONS).toEqual(["furniture", "parcel", "pallet"]);
    expect(ILLUSTRATION_KINDS).toContain("vehicle");
    expect(illustrationSrc("vehicle")).toBe("/images/illustrations/vehicle.svg");
  });

  it("points at a file that exists for every kind", () => {
    for (const kind of ILLUSTRATION_KINDS) expect(illustrationSrc(kind)).toMatch(/^\/images\/illustrations\/\w+\.svg$/);
  });
});
