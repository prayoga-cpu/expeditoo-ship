import { describe, expect, it } from "vitest";

import en from "../../../../../messages/en.json";
import fr from "../../../../../messages/fr.json";

/**
 * Wording the client asked for in December (R4, R6, M1, S2), pinned at the
 * catalogue so a later pass over the strings cannot quietly undo it.
 */
describe("the client's December wording", () => {
  it("names the vehicle in the access height, wherever it is printed", () => {
    expect(fr.create.what.accessHeight).toBe("Hauteur maximale d'accès au véhicule");
    expect(fr.myJobs.detail.accessHeight).toBe(fr.create.what.accessHeight);
    expect(en.create.what.accessHeight).toBe("Maximum access height for the vehicle");
    expect(en.myJobs.detail.accessHeight).toBe(en.create.what.accessHeight);
  });

  it("says loading and/or unloading help in all five places", () => {
    const full = "Aide au chargement et/ou déchargement";
    expect(fr.create.what.help).toBe(full);
    expect(fr.myJobs.detail.needsHelp).toBe(full);
    expect(fr.myJobs.summary.needsHelp).toBe(full);
    expect(fr.jobBoard.card.needsHelp).toBe(full);
    expect(fr.driver.shipmentDetail.needsHelp).toBe(`${full} requise`);
    expect(en.create.what.help).toBe("Help with loading and/or unloading");
  });

  it("asks for photos to help the carrier, not as an option", () => {
    expect(fr.marketing.howItWorks.step1.desc).toContain("pour aider le transporteur");
    expect(fr.marketing.howItWorks.step1.desc).not.toContain("si vous le souhaitez");
    expect(fr.marketing.services.parcels.desc).not.toContain("si vous le souhaitez");
    expect(en.marketing.howItWorks.step1.desc).toContain("Add photos to help the carrier.");
  });

  it("invites to sign up for free on the sign-in page", () => {
    expect(fr.auth.login.signUp).toBe("S'inscrire gratuitement");
    expect(en.auth.login.signUp).toBe("Sign up for free");
  });

  it("uses no non-breaking space in what it wrote", () => {
    const written = [
      fr.create.what.accessHeight,
      fr.create.what.help,
      fr.marketing.howItWorks.step1.desc,
      fr.marketing.services.parcels.desc,
      fr.auth.login.signUp,
    ];
    for (const text of written) expect(text).not.toMatch(/[\u00a0\u202f]/);
  });
});
