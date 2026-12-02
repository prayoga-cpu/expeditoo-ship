import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

/**
 * Client feedback of 2026-11-25 (docs/specs/client_feedback_2026_11_25_spec.md),
 * the parts that are words.
 */
describe("the hero's words", () => {
  it("names the service « transport partagé » in the badge", () => {
    // « Change étranger by Etranger » (client, 1 Dec): capitalised, and kept
    // accented — « Étranger » is the word he asked for with its capital.
    expect(fr.marketing.hero.badge).toBe(
      "Transport partagé d'objets, meubles et déménagements · France et Étranger"
    );
    expect(en.marketing.hero.badge).toBe(
      "Shared transport of items, furniture and home moves · France and abroad"
    );
  });

  // The owner, 2026-12-01: « update the title to be "le transport rapide et
  // sécurisé au meilleur prix" » (supersedes « Ajouter partagé après transport »).
  it("sets the headline to the client's words, exactly", () => {
    expect(fr.marketing.hero.title).toBe("Le transport rapide et sécurisé au meilleur prix");
    expect(en.marketing.hero.title).toBe("Fast, secure transport at the best price");
  });

  it("says « Des transporteurs vous envoient leur prix », with no « vérifiés »", () => {
    expect(fr.marketing.hero.subtitle).toContain("Des transporteurs vous envoient leur prix");
  });
});

/** « Enlever le mot vérifiés après Des transporteurs » — everywhere it reads as an adjective. */
describe("« vérifiés » after « transporteurs »", () => {
  const ADJECTIVE = /(transporteurs?|déménageurs?|chauffeurs?|carriers?|movers?)\s+(vérifiés?|verified|vetted)/i;
  const strings = (node: unknown, out: string[] = []): string[] => {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) node.forEach((n) => strings(n, out));
    else if (node && typeof node === "object") Object.values(node).forEach((n) => strings(n, out));
    return out;
  };

  it.each([
    ["fr", fr],
    ["en", en],
  ])("is gone from the %s catalogue", (_lang, catalogue) => {
    expect(strings(catalogue).filter((s) => ADJECTIVE.test(s))).toEqual([]);
  });
});
