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
import { article as prix } from "./articles/prix-du-transport-d-un-meuble";
import { article as occasion } from "./articles/faire-livrer-un-meuble-achete-d-occasion";
import { article as canape } from "./articles/transporter-un-canape";
import { article as electromenager } from "./articles/transporter-un-refrigerateur-ou-un-lave-linge";
import { article as matelas } from "./articles/transporter-un-matelas";
import { article as armoire } from "./articles/deplacer-et-transporter-une-armoire";
import { article as moto } from "./articles/faire-transporter-une-moto-ou-un-scooter";
import { article as miroir } from "./articles/transporter-un-miroir-ou-un-tableau";
import { article as camion } from "./articles/quel-camion-pour-demenager";
import { article as coffreFort } from "./articles/transporter-un-coffre-fort";
import { article as billard } from "./articles/transporter-un-billard";
import { article as aquarium } from "./articles/transporter-un-aquarium";
import { article as velo } from "./articles/envoyer-ou-transporter-un-velo";
import { article as palette } from "./articles/envoyer-une-palette";
import { article as stationnement } from "./articles/autorisation-de-stationnement-pour-un-demenagement";
import { article as chauffeur } from "./articles/camion-avec-chauffeur-pour-un-demenagement";
import { article as checklist } from "./articles/checklist-demenagement";
import { article as caveAVin } from "./articles/transporter-une-cave-a-vin";
import { article as plantes } from "./articles/transporter-des-plantes";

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
  prix,
  occasion,
  canape,
  electromenager,
  matelas,
  armoire,
  moto,
  miroir,
  camion,
  coffreFort,
  billard,
  aquarium,
  velo,
  palette,
  stationnement,
  chauffeur,
  checklist,
  caveAVin,
  plantes,
]);

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
