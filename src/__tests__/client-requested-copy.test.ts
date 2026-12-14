import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

/**
 * Wording the client asked for through the in-app feedback console that has
 * already been lost once. Each was fixed in 2.47.0 (23 Sept 2026) and undone
 * later by a pass over the whole catalogue — `c394703` put the size hints back
 * the same day, and the 2.98.0 copy audit (`6a6e5ac`) put the board title back.
 * Both were reopened on 2026-12-07; this pins them, with the ticket each one
 * answers, so the next audit meets a failing test before it meets the client.
 */
describe("copy the client asked for, and asked for again", () => {
  // Ticket #NMMU_UU2: « Replace title "Missions" by "voir les demandes" ».
  it("titles the board « Voir les demandes »", () => {
    expect(fr.jobBoard.title).toBe("Voir les demandes");
  });

  // V20 (13 Dec): « Add "je recherche des transports" before "voir les demandes" ».
  it("puts « Je recherche des transports » above the board title", () => {
    expect(fr.jobBoard.lead).toBe("Je recherche des transports");
  });

  // V1 (13 Dec): the page of deliveries has one name.
  it("calls the deliveries page « Livraisons » in the bar and in its title", () => {
    expect(fr.common.navigation.bar.shipments).toBe("Livraisons");
    expect(fr.deliveries.title).toBe("Livraisons");
  });

  // V4 / V8 (13 Dec): the card's sentences in the client's words.
  it("words the saved-card nudge as the client asked", () => {
    expect(fr.dashboard.cardNudge.title).toBe(
      "Enregistrez une carte pour faciliter le paiement de votre demande de transport"
    );
    expect(fr.profile.paymentMethods.emptyDesc).toContain("facilement et en toute sécurité");
  });

  // Ticket #M_WZBE34: « Delete these texts in SIZE field: (facultatif) /
  // Passez cette étape si vous ne savez pas ».
  it("labels the size field « Taille », with no « facultatif » and no skip hint", () => {
    expect(fr.create.what.size).toBe("Taille");
    expect(en.create.what.size).toBe("Size");
    expect(fr.create.what).not.toHaveProperty("sizeSkipHint");
    expect(en.create.what).not.toHaveProperty("sizeSkipHint");
  });
});
