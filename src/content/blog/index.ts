import { sortArticles } from "@/lib/blog";
import type { Article } from "./types";
import { article as meuble } from "./articles/faire-transporter-un-meuble";
import { article as emballer } from "./articles/emballer-un-meuble-pour-le-transport";
import { article as mesurer } from "./articles/mesurer-et-peser-un-objet-a-transporter";
import { article as comparer } from "./articles/comparer-les-offres-de-transport";
import { article as piano } from "./articles/faire-transporter-un-piano";
import { article as dommage } from "./articles/objet-abime-a-la-livraison-les-bons-reflexes";
import { article as etranger } from "./articles/envoyer-un-objet-a-l-etranger";
import { article as encheres } from "./articles/transporter-un-lot-achete-aux-encheres";
import { article as demenagement } from "./articles/petit-demenagement-utilitaire-ou-transporteur";
import { article as transporteur } from "./articles/devenir-transporteur-occasionnel";

/**
 * Every published guide (docs/specs/blog_guides_spec.md). Adding one is adding
 * a file under `articles/` and a line here; `blog-content.test.ts` refuses a
 * guide that is thin, repeats a slug, links nowhere or claims what the site
 * does not.
 */
export const ARTICLES: readonly Article[] = sortArticles([
  meuble,
  emballer,
  mesurer,
  comparer,
  piano,
  dommage,
  etranger,
  encheres,
  demenagement,
  transporteur,
]);

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
