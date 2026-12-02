import { describe, expect, it } from "vitest";

import { jobFormSchema } from "../schemas";

/**
 * The client mirror exists so the form can validate per step without a round
 * trip, which only helps if it agrees with `listings.dto.ts`. These tests cover
 * the rules the old mirror left out — France bounds and the minimum route —
 * because those were the two that let the form submit work the API then
 * rejected with a code the form had no message for.
 */

const LYON = { lat: 45.75, lng: 4.85, address: "12 rue A", city: "Lyon" };
const MARSEILLE = { lat: 43.3, lng: 5.37, address: "3 rue B", city: "Marseille" };

const iso = (offsetHours: number) => {
  const d = new Date(Date.now() + offsetHours * 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
};

const endpoint = (over: Record<string, unknown> = {}) => ({
  ...LYON,
  postalCode: "69003",
  country: "FR",
  locationType: "house",
  contactPhone: "0612345678",
  ...over,
});

const form = (over: Record<string, unknown> = {}) => ({
  title: "Two-seater sofa and a table",
  description: "A sofa and a coffee table, ground floor at both ends please.",
  weightBracket: "upTo100",
  quantity: "1",
  isFragile: false,
  needsHelp: false,
  isFlexible: false,
  photos: [],
  pickup: endpoint(),
  dropoff: endpoint({ ...MARSEILLE, postalCode: "13001" }),
  pickupFrom: iso(48),
  pickupUntil: iso(56),
  dropoffFrom: iso(72),
  dropoffUntil: iso(80),
  // Full sets: what `resolveTimingWindows` derives for an exact request.
  pickupDays: [1, 2, 3, 4, 5, 6, 7],
  pickupPeriods: ["morning", "afternoon", "evening"],
  dropoffDays: [1, 2, 3, 4, 5, 6, 7],
  dropoffPeriods: ["morning", "afternoon", "evening"],
  budgetEuros: "250",
  ...over,
});

/** Every message this schema raises, flattened, so a test can look one up. */
const messages = (input: unknown): string[] => {
  const result = jobFormSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("jobFormSchema", () => {
  it("accepts a complete Lyon → Marseille request", () => {
    expect(jobFormSchema.safeParse(form()).success).toBe(true);
  });

  it("rejects a pickup outside France", () => {
    // Berlin. The server answers LOCATION_OUT_OF_COUNTRY; the form should have
    // said so before the round trip.
    const berlin = endpoint({ lat: 52.52, lng: 13.4, city: "Berlin" });

    expect(messages(form({ pickup: berlin }))).toContain(
      "create.validation.outsideCountry"
    );
  });

  it("accepts the same Berlin pin once the end says Germany", () => {
    const berlin = endpoint({
      lat: 52.52,
      lng: 13.4,
      city: "Berlin",
      postalCode: "10115",
      country: "DE",
    });

    expect(messages(form({ pickup: berlin }))).not.toContain(
      "create.validation.outsideCountry"
    );
  });

  it("rejects a delivery outside France", () => {
    const london = endpoint({ lat: 51.5, lng: -0.12, city: "London" });

    expect(messages(form({ dropoff: london }))).toContain(
      "create.validation.outsideCountry"
    );
  });

  it("rejects two points closer than the minimum route", () => {
    // Roughly 40 m apart — a job nobody would drive. Another street number:
    // the same one is the same address, said in those words (below).
    const nextDoor = endpoint({
      lat: 45.7504,
      lng: 4.85,
      address: "14 rue A",
      postalCode: "69003",
    });

    expect(messages(form({ dropoff: nextDoor }))).toContain(
      "create.validation.tooClose"
    );
  });

  // saved_addresses_spec.md §3.3: the owner's « Suivant » refused in silence.
  it("says the address is the same when both ends are", () => {
    expect(messages(form({ dropoff: endpoint() }))).toEqual([
      "create.validation.sameAddress",
    ]);
  });

  it("sees the same address without pins, and through case and accents", () => {
    const typed = { lat: undefined, lng: undefined };
    const pickup = endpoint({ ...typed, address: "12 Rue de l'Église" });
    const dropoff = endpoint({ ...typed, address: "12 rue de l eglise", city: "LYON" });

    expect(messages(form({ pickup, dropoff }))).toContain(
      "create.validation.sameAddress"
    );
  });

  it("does not call the same street in another town the same address", () => {
    const villeurbanne = endpoint({
      lat: undefined,
      lng: undefined,
      city: "Villeurbanne",
      postalCode: "69100",
    });

    expect(messages(form({ dropoff: villeurbanne }))).not.toContain(
      "create.validation.sameAddress"
    );
  });

  it("accepts a manually-typed endpoint with no pin at all", () => {
    const noPin = endpoint({ lat: undefined, lng: undefined });

    expect(jobFormSchema.safeParse(form({ pickup: noPin })).success).toBe(
      true
    );
  });

  it("has nothing to bound-check against France when there is no pin", () => {
    // A typed address is never verified against a gazetteer — that is the
    // tradeoff manual entry accepts — so there is no coordinate to be
    // outside France with.
    const noPin = endpoint({ lat: undefined, lng: undefined });

    expect(messages(form({ pickup: noPin }))).not.toContain(
      "create.validation.outsideCountry"
    );
  });

  it("wants the link resolved before a place given as a link can pass", () => {
    const pasting = endpoint({
      locationEntry: "link",
      lat: undefined,
      lng: undefined,
      note: "Blue gate",
    });

    expect(messages(form({ pickup: pasting }))).toContain(
      "create.validation.mapLinkRequired"
    );
  });

  it("makes a place given as a link describe the spot", () => {
    // The link gives the carrier a point, not what to look for there.
    const linked = endpoint({ locationEntry: "link", note: "   " });

    expect(messages(form({ pickup: linked }))).toContain(
      "create.validation.linkNoteRequired"
    );
  });

  it("accepts a resolved link that carries a note", () => {
    const linked = endpoint({
      locationEntry: "link",
      note: "Blue gate on the left, 200 m after the church",
    });

    expect(jobFormSchema.safeParse(form({ pickup: linked })).success).toBe(
      true
    );
  });

  it("still leaves the note optional for a typed address", () => {
    const typed = endpoint({
      locationEntry: "address",
      lat: undefined,
      lng: undefined,
    });

    expect(messages(form({ pickup: typed }))).not.toContain(
      "create.validation.linkNoteRequired"
    );
  });

  it("skips the minimum-route check when either endpoint has no pin", () => {
    // Same two street addresses as the "too close" case above would trip —
    // but with no coordinates on one side, there is nothing to measure.
    const noPin = endpoint({
      lat: undefined,
      lng: undefined,
      postalCode: "69003",
    });

    expect(messages(form({ dropoff: noPin }))).not.toContain(
      "create.validation.tooClose"
    );
  });

  it("wants all three dimensions or none, in exact mode", () => {
    expect(
      messages(form({ sizeMode: "exact", lengthCm: "120" }))
    ).toContain("create.validation.dimensionsPartial");
    expect(
      jobFormSchema.safeParse(
        form({ sizeMode: "exact", lengthCm: "120", widthCm: "80", heightCm: "70" })
      ).success
    ).toBe(true);
  });

  it("ignores a stale dimension left behind under a size preset", () => {
    // The three fields are off screen in `preset` mode. A value one of them
    // still holds is not the answer the person gave, so it cannot fail a
    // submit — `resolveDimensions` will not send it either.
    expect(
      jobFormSchema.safeParse(
        form({ sizeMode: "preset", sizePreset: "l", lengthCm: "120" })
      ).success
    ).toBe(true);
  });

  it("treats an emptied dimension as absent, not as zero", () => {
    // `z.coerce.number()` reads "" as 0, which passed `.min(0)` and failed
    // `.positive()` complaining about zero — neither of which is what the
    // person did. Blank must mean "not given".
    const parsed = jobFormSchema.safeParse(
      form({ sizeMode: "exact", lengthCm: "", widthCm: "", heightCm: "" })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.lengthCm).toBeUndefined();
  });

  it("requires a weight bracket", () => {
    expect(messages(form({ weightBracket: undefined }))).toContain(
      "create.validation.weightRequired"
    );
  });

  it("accepts a bracket with no size at all", () => {
    const parsed = jobFormSchema.safeParse(
      form({ weightBracket: "upTo5", sizePreset: undefined })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.sizePreset).toBeUndefined();
  });

  it("makes the freight bracket state a figure", () => {
    expect(messages(form({ weightBracket: "over1000" }))).toContain(
      "create.validation.weightRequired"
    );
  });

  it("rejects a freight figure that is not above the bracket it sits in", () => {
    expect(
      messages(form({ weightBracket: "over1000", exactWeightKg: "900" }))
    ).toContain("create.validation.weightAboveBracket");
  });

  it("accepts a freight figure above one tonne", () => {
    expect(
      jobFormSchema.safeParse(
        form({ weightBracket: "over1000", exactWeightKg: "12000" })
      ).success
    ).toBe(true);
  });

  it("still refuses more than the 44 t the DTO allows", () => {
    expect(
      messages(form({ weightBracket: "over1000", exactWeightKg: "50000" }))
    ).toContain("create.validation.weightMax");
  });

  it("accepts an optional real weight that fits inside a lighter bracket", () => {
    expect(
      jobFormSchema.safeParse(
        form({ weightBracket: "upTo30", exactWeightKg: "12" })
      ).success
    ).toBe(true);
  });

  it("rejects an optional real weight that overshoots the bracket it sits in", () => {
    // The figure refines the bracket rather than replacing it — going over
    // the ceiling means the bracket itself was too low.
    expect(
      messages(form({ weightBracket: "upTo30", exactWeightKg: "45" }))
    ).toContain("create.validation.weightExceedsBracket");
  });

  it("never asks the 'not sure' bracket to reconcile a figure with itself", () => {
    // notSure resolves to a ceiling like any other bracket, so nothing stops
    // a stray exactWeightKg reaching validation — it just must not be
    // compared against a bracket that was never a real commitment.
    expect(
      jobFormSchema.safeParse(
        form({ weightBracket: "notSure", exactWeightKg: "12000" })
      ).success
    ).toBe(true);
  });

  it("accepts an item with a stated packaging level", () => {
    expect(
      jobFormSchema.safeParse(form({ packagingLevel: "protected" })).success
    ).toBe(true);
    expect(
      jobFormSchema.safeParse(form({ packagingLevel: "boxed" })).success
    ).toBe(true);
  });

  it("leaves packaging level unstated by default", () => {
    const parsed = jobFormSchema.safeParse(form());
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.packagingLevel).toBeUndefined();
  });

  // cargo_packaging_services_spec.md §1: what the carrier must do, beside the
  // state above. Never required; `PackagingField` keeps them coherent.
  it("asks for no packaging service by default", () => {
    const parsed = jobFormSchema.safeParse(form());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.needsProtection).toBe(false);
      expect(parsed.data.needsPackaging).toBe(false);
    }
  });

  it("accepts both packaging services at once", () => {
    const parsed = jobFormSchema.safeParse(
      form({ needsProtection: true, needsPackaging: true })
    );
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.needsProtection).toBe(true);
      expect(parsed.data.needsPackaging).toBe(true);
    }
  });

  it("makes an apartment declare its floor", () => {
    const flat = endpoint({ locationType: "apartment" });

    expect(messages(form({ pickup: flat }))).toContain(
      "create.validation.floorRequired"
    );
  });

  // client_feedback_2026_10_31_spec.md §0 I: a lift from the first floor up.
  it("asks an upstairs apartment about its lift", () => {
    const flat = endpoint({ locationType: "apartment", floor: "3" });

    expect(messages(form({ pickup: flat }))).toContain(
      "create.validation.liftRequired"
    );
  });

  it("does not ask a ground-floor apartment about a lift", () => {
    const flat = endpoint({ locationType: "apartment", floor: "0" });

    expect(jobFormSchema.safeParse(form({ pickup: flat })).success).toBe(true);
  });

  it("takes « Non » for an answer about the lift", () => {
    const flat = endpoint({ locationType: "apartment", floor: "2", hasLift: false });

    expect(jobFormSchema.safeParse(form({ pickup: flat })).success).toBe(true);
  });

  it("accepts an apartment that declares both", () => {
    const flat = endpoint({ locationType: "apartment", floor: "3", hasLift: true });

    expect(jobFormSchema.safeParse(form({ pickup: flat })).success).toBe(true);
  });

  it("rejects a pickup window that ends before it starts", () => {
    expect(
      messages(form({ pickupFrom: iso(56), pickupUntil: iso(48) }))
    ).toContain("create.validation.pickupWindow");
  });

  it("rejects a delivery that starts before the pickup", () => {
    expect(
      messages(form({ dropoffFrom: iso(24), dropoffUntil: iso(30) }))
    ).toContain("create.validation.deliveryBeforePickup");
  });

  it("parses the datetime-local strings the form actually submits", () => {
    const parsed = jobFormSchema.safeParse(form());

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.pickupFrom).toBeInstanceOf(Date);
  });

  it("accepts a short description, five characters or more", () => {
    expect(
      jobFormSchema.safeParse(form({ description: "A box" })).success
    ).toBe(true);
  });

  // Optional since 2.63.0 (client_feedback_2026_10_spec.md §8).
  it("accepts an empty or a short description", () => {
    expect(messages(form({ description: "" }))).toEqual([]);
    expect(messages(form({ description: "Hi" }))).toEqual([]);
  });

  it("still caps a description at 5000 characters", () => {
    expect(messages(form({ description: "x".repeat(5001) })).length).toBeGreaterThan(0);
  });

  it("accepts the 'I'm not sure' weight bracket", () => {
    expect(
      jobFormSchema.safeParse(form({ weightBracket: "notSure" })).success
    ).toBe(true);
  });

  it("accepts a fragile note", () => {
    const parsed = jobFormSchema.safeParse(
      form({ isFragile: true, fragileNote: "Glass top, keep upright" })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.fragileNote).toBe(
      "Glass top, keep upright"
    );
  });

  it("rejects a fragile note over 300 characters", () => {
    expect(
      messages(form({ isFragile: true, fragileNote: "x".repeat(301) }))
    ).toContain("create.validation.fragileNoteMax");
  });

  it("does not require a contact phone at pickup or dropoff (client, 1 Dec)", () => {
    expect(
      messages(form({ pickup: endpoint({ contactPhone: "" }) }))
    ).not.toContain("create.validation.invalidPhone");
    expect(
      messages(form({ dropoff: endpoint({ contactPhone: "   " }) }))
    ).not.toContain("create.validation.invalidPhone");
  });

  it("rejects a contact phone that is not a real French number", () => {
    expect(
      messages(form({ pickup: endpoint({ contactPhone: "not-a-phone" }) }))
    ).toContain("create.validation.invalidPhone");
  });

  it("accepts a contact phone with spacing, and one in +33 form", () => {
    expect(
      jobFormSchema.safeParse(
        form({ pickup: endpoint({ contactPhone: "06 12 34 56 78" }) })
      ).success
    ).toBe(true);
    expect(
      jobFormSchema.safeParse(
        form({
          dropoff: endpoint({
            ...MARSEILLE,
            postalCode: "13001",
            contactPhone: "+33612345678",
          }),
        })
      ).success
    ).toBe(true);
  });

  it("leaves the carrier note and contact name optional", () => {
    expect(jobFormSchema.safeParse(form()).success).toBe(true);
  });

  it("accepts a carrier note with access instructions", () => {
    const parsed = jobFormSchema.safeParse(
      form({
        pickup: endpoint({
          note: "Second floor, past the red door",
          contactName: "Marie",
        }),
      })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.pickup.note).toBe("Second floor, past the red door");
      expect(parsed.data.pickup.contactName).toBe("Marie");
    }
  });

  it("rejects a carrier note over 300 characters", () => {
    expect(
      messages(form({ pickup: endpoint({ note: "x".repeat(301) }) }))
    ).toContain("create.validation.noteMax");
  });

  it("rejects a contact name over 120 characters", () => {
    expect(
      messages(form({ pickup: endpoint({ contactName: "x".repeat(121) }) }))
    ).toContain("create.validation.contactNameMax");
  });
});

// numeric_input_spec.md §7–8: what the boxes hold is text, « 40,5 » in French.
describe("jobFormSchema — typed numbers", () => {
  const dated = { dropoffFrom: iso(24), dropoffUntil: iso(30) };
  const flat = (floor: unknown) =>
    endpoint({ locationType: "apartment", floor, hasLift: false });

  it.each([
    ["40,5", 40.5],
    ["40.5", 40.5],
    ["040", 40],
    ["1", 1],
    ["100000", 100_000],
  ])("reads a budget of %j as %d euros", (text, euros) => {
    const parsed = jobFormSchema.safeParse(form({ budgetEuros: text }));

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.budgetEuros).toBe(euros);
  });

  it("refuses a budget under the server's 1 €", () => {
    expect(messages(form({ budgetEuros: "0,50" }))).toContain(
      "create.validation.budgetMin"
    );
  });

  it("refuses a budget over the server's 100 000 €", () => {
    expect(messages(form({ budgetEuros: "100001" }))).toContain(
      "create.validation.budgetMax"
    );
    expect(messages(form({ budgetEuros: "100000,01" }))).toContain(
      "create.validation.budgetMax"
    );
  });

  it("asks for a blank budget first, and still runs the date rules", () => {
    const parsed = jobFormSchema.safeParse(form({ budgetEuros: "", ...dated }));

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const budget = parsed.error.issues.filter((i) => i.path[0] === "budgetEuros");
      // The resolver shows the first issue on a field.
      expect(budget[0].message).toBe("create.validation.budgetRequired");
      expect(parsed.error.issues.map((i) => i.message)).toContain(
        "create.validation.deliveryBeforePickup"
      );
    }
  });

  it("reads dimensions typed with a comma", () => {
    const parsed = jobFormSchema.safeParse(
      form({ sizeMode: "exact", lengthCm: "45,5", widthCm: "30", heightCm: "20.5" })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.lengthCm).toBe(45.5);
      expect(parsed.data.heightCm).toBe(20.5);
    }
  });

  it("still runs the date rules with the dimensions as text", () => {
    // `z.coerce.number()` read « 45,5 » as NaN, a type error that skipped them.
    const raised = messages(
      form({
        sizeMode: "exact",
        lengthCm: "45,5",
        widthCm: "30",
        heightCm: "20",
        ...dated,
      })
    );

    expect(raised).toContain("create.validation.deliveryBeforePickup");
  });

  it("reads an exact weight typed with a comma", () => {
    const parsed = jobFormSchema.safeParse(
      form({ weightBracket: "over1000", exactWeightKg: "1500,5" })
    );

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.exactWeightKg).toBe(1500.5);
  });

  it("answers a blank or zero quantity in words", () => {
    expect(messages(form({ quantity: "" }))).toContain(
      "create.validation.quantityMin"
    );
    expect(messages(form({ quantity: "0" }))).toContain(
      "create.validation.quantityMin"
    );
  });

  it("reads a quantity held as text or as a number", () => {
    for (const quantity of ["3", 3]) {
      const parsed = jobFormSchema.safeParse(form({ quantity }));
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.quantity).toBe(3);
    }
  });

  it("takes as many items as the quantity box holds, and says so past it", () => {
    for (const quantity of ["1200", "99999", 99_999]) {
      expect(messages(form({ quantity }))).toEqual([]);
    }
    // A sixth digit typed is refused without a word; item rows, held as
    // their sum, add up past it.
    for (const quantity of ["100000", 120_000]) {
      expect(messages(form({ quantity }))).toContain(
        "create.validation.quantityMax"
      );
    }
  });

  it("answers a floor below the ground floor, or between two, in words", () => {
    expect(messages(form({ pickup: flat(-1) }))).toContain(
      "create.validation.floorMin"
    );
    expect(messages(form({ pickup: flat("1,5") }))).toContain(
      "create.validation.wholeNumber"
    );
  });

  it("reads floor 0 as the ground floor, not as no floor", () => {
    for (const floor of ["0", 0]) {
      const parsed = jobFormSchema.safeParse(form({ pickup: flat(floor) }));
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.pickup.floor).toBe(0);
    }
  });
});

// The client typed 1000 BRUXELLES and was told "Doit comporter 5 chiffres"
// (postal_codes_abroad_spec.md): a job can start or end abroad. Since 2.76.0
// the code is read in the end's own country (client_feedback_2026_10_31_spec.md
// §6.2).
describe("jobFormSchema — postal codes", () => {
  it.each([
    ["1000", "BE"],
    ["75011", "FR"],
    ["010011", "RO"],
    ["1012 AB", "NL"],
  ])("accepts %s in %s on a typed address", (code, country) => {
    const typed = endpoint({ lat: undefined, lng: undefined, postalCode: code, country });

    expect(messages(form({ dropoff: typed }))).not.toContain(
      "create.validation.postalCode"
    );
  });

  it.each(["123", "1234567", "75 011", "AB123", "1000"])("refuses %j in France", (code) => {
    expect(messages(form({ dropoff: endpoint({ postalCode: code }) }))).toContain(
      "create.validation.postalCode"
    );
  });

  it("refuses a French code given as Belgian", () => {
    const typed = endpoint({ lat: undefined, lng: undefined, country: "BE" });

    expect(messages(form({ dropoff: typed }))).toContain("create.validation.postalCode");
  });

  it("requires one where the country's format is known", () => {
    const typed = endpoint({ lat: undefined, lng: undefined, postalCode: "" });

    expect(messages(form({ dropoff: typed }))).toContain("create.validation.postalCode");
  });
});

// 2.94.0 — every country and territory (postal_codes_abroad_spec.md §5): the
// fourteen detailed ones keep their rule; anywhere else the code is optional.
describe("jobFormSchema — every other country", () => {
  const far = (over: Record<string, unknown>) =>
    form({ dropoff: endpoint({ lat: undefined, lng: undefined, ...over }) });

  it.each([
    ["10001", "US"],
    ["SW1A 1AA", "GB"],
    ["100-0001", "JP"],
    ["20250", "MA"],
    ["", "AE"],
    ["", "SN"],
    ["97400", "RE"],
  ])("accepts %j in %s", (postalCode, country) => {
    expect(messages(far({ postalCode, country }))).toEqual([]);
  });

  it("refuses what no country writes, in words that name no format", () => {
    const found = messages(far({ postalCode: "1", country: "US" }));

    expect(found).toContain("create.validation.postalCodeGeneric");
    expect(found).not.toContain("create.validation.postalCode");
  });

  it("refuses a country that does not exist", () => {
    const result = jobFormSchema.safeParse(far({ postalCode: "", country: "XX" }));

    expect(result.success).toBe(false);
  });

  it("takes a pin anywhere in a country with no box", () => {
    const tokyo = endpoint({ lat: 35.68, lng: 139.69, postalCode: "100-0001", country: "JP" });

    expect(messages(form({ dropoff: tokyo }))).not.toContain("create.validation.outsideCountry");
  });

  it("still refuses that pin as French", () => {
    const tokyo = endpoint({ lat: 35.68, lng: 139.69, postalCode: "75011" });

    expect(messages(form({ dropoff: tokyo }))).toContain("create.validation.outsideCountry");
  });
});

// client_feedback_2026_10_31_spec.md §2
describe("jobFormSchema — a move", () => {
  const move = (over: Record<string, unknown> = {}) =>
    form({
      jobKind: "moving",
      title: "",
      weightBracket: undefined,
      movingSizeMode: "surface",
      movingSurfaceM2: "65",
      // Houses, so a move asks their floors: given, ground floor both.
      pickup: endpoint({ floor: "0" }),
      dropoff: endpoint({ ...MARSEILLE, postalCode: "13001", floor: "0" }),
      ...over,
    });

  it("needs no title and no weight bracket", () => {
    expect(jobFormSchema.safeParse(move()).success).toBe(true);
  });

  it("needs the home's surface", () => {
    expect(messages(move({ movingSurfaceM2: "" }))).toContain(
      "create.validation.movingSurfaceRequired"
    );
  });

  it("needs the volume once « Je connais le volume exact » is on", () => {
    expect(messages(move({ movingSizeMode: "volume" }))).toContain(
      "create.validation.movingVolumeRequired"
    );
    expect(
      jobFormSchema.safeParse(move({ movingSizeMode: "volume", movingVolumeM3: "30,5" }))
        .success
    ).toBe(true);
  });

  it("holds the sizes to their range", () => {
    expect(messages(move({ movingSurfaceM2: "2" }))).toContain(
      "create.validation.movingSurfaceRange"
    );
    expect(
      messages(move({ movingSizeMode: "volume", movingVolumeM3: "500" }))
    ).toContain("create.validation.movingVolumeRange");
  });

  it("asks every end with floors for its floor", () => {
    const office = endpoint({ locationType: "office" });

    expect(messages(move({ pickup: office }))).toContain(
      "create.validation.floorRequired"
    );
    // The same office on items may leave it unsaid.
    expect(messages(form({ pickup: office }))).not.toContain(
      "create.validation.floorRequired"
    );
  });

  it("does not ask a warehouse for a floor, even on a move", () => {
    const warehouse = endpoint({ locationType: "warehouse" });

    expect(messages(move({ pickup: warehouse }))).not.toContain(
      "create.validation.floorRequired"
    );
  });

  it("still wants a title and a weight on items", () => {
    const raised = messages(form({ title: "", weightBracket: undefined }));

    expect(raised).toContain("create.validation.titleShort");
    expect(raised).toContain("create.validation.weightRequired");
  });
});

// publication_timing_spec.md §3.6, request_availability_spec.md §4
describe("jobFormSchema — the When step", () => {
  // 2030-01-05 is a Saturday, 2030-01-06 a Sunday.
  const weekend = {
    isFlexible: true,
    pickupFrom: "2030-01-05T06:00",
    pickupUntil: "2030-01-06T22:00",
    dropoffFrom: "2030-01-07T06:00",
    dropoffUntil: "2030-01-08T22:00",
  };

  it("runs the date rules while the budget is still blank", () => {
    // The budget is typed on the step after this one. Seeded blank it is an
    // ordinary issue, so the cross-date rules still run on "Suivant".
    const raised = messages(
      form({ budgetEuros: "", dropoffFrom: iso(24), dropoffUntil: iso(30) })
    );

    expect(raised).toContain("create.validation.budgetRequired");
    expect(raised).toContain("create.validation.deliveryBeforePickup");
  });

  it("lost the date rules entirely while the budget was unset", () => {
    // Why the form now seeds it: an unset number is a type error, which
    // aborts the object before its `superRefine` runs.
    const raised = messages(
      form({ budgetEuros: undefined, dropoffFrom: iso(24), dropoffUntil: iso(30) })
    );

    expect(raised).not.toContain("create.validation.deliveryBeforePickup");
  });

  it("refuses a flexible range in which no ticked weekday falls", () => {
    const parsed = jobFormSchema.safeParse(
      form({ ...weekend, pickupDays: [1, 2, 3, 4, 5] })
    );

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues).toContainEqual(
        expect.objectContaining({
          message: "create.validation.noAllowedDay",
          path: ["pickupDays"],
        })
      );
    }
  });

  it("accepts the range once one ticked weekday falls inside it", () => {
    expect(
      jobFormSchema.safeParse(form({ ...weekend, pickupDays: [6] })).success
    ).toBe(true);
  });

  it("checks delivery weekdays the same way", () => {
    // Monday 7 → Tuesday 8, with only the weekend ticked.
    expect(messages(form({ ...weekend, dropoffDays: [6, 7] }))).toContain(
      "create.validation.noAllowedDay"
    );
  });

  it("reports a cleared flexible date instead of throwing", () => {
    // A cleared « Du » reaches the root refinement as the raw "" the failed
    // `.pipe` left behind.
    const input = form({ ...weekend, pickupFrom: "" });

    expect(() => jobFormSchema.safeParse(input)).not.toThrow();
    expect(messages(input)).toContain("create.validation.dateRequired");
  });

  it("leaves weekdays alone for an exact request", () => {
    expect(
      jobFormSchema.safeParse(
        form({ ...weekend, isFlexible: false, pickupDays: [1] })
      ).success
    ).toBe(true);
  });

  it("does not judge a schedule against the clock", () => {
    // When a request may go live is a publication question, asked by
    // `publication.ts` on « Publier » — never one that blocks a draft.
    expect(
      jobFormSchema.safeParse(
        form({ publishMode: "schedule", scheduledPublishAt: iso(-1) })
      ).success
    ).toBe(true);
  });
});
