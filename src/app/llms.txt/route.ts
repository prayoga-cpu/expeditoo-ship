import { ARTICLES } from "@/content/blog";
import { SITE_DEFINITION, SITE_NAME, SITE_TAGLINE, absoluteUrl, supportEmail } from "@/lib/seo/site";

/**
 * `/llms.txt` — a plain-text brief for language models and answer engines
 * (https://llmstxt.org): what the site is, what it does, and where the facts
 * live. Every statement is one the site already makes in its own pages.
 */
export const dynamic = "force-static";

const guides = () =>
  ARTICLES.map((a) => `- [${a.title}](${absoluteUrl(`/blog/${a.slug}`)}): ${a.description}`).join("\n");

export function GET() {
  const body = `# ${SITE_NAME}

> ${SITE_DEFINITION}

${SITE_TAGLINE}.

## Comment ça marche
- Le client décrit ce qu'il transporte, d'où à où, et à quelle date. Publier une demande est gratuit.
- Des transporteurs envoient leur prix, leurs créneaux et leur véhicule. Le client compare et choisit : le prix le plus bas n'est jamais retenu automatiquement.
- Le client ne paie qu'en acceptant une offre : le prix de l'offre et les frais de service, affichés avant le paiement. Rien n'est débité avant.
- Le transporteur photographie l'objet au retrait et à la livraison ; chaque photo porte l'heure et le lieu.

## Transporteurs
- Chauffeurs Expeditop et transporteurs professionnels. Chaque dossier (documents, véhicule) est vérifié par l'équipe avant la première offre ; la validation n'est jamais automatique.

## Pages
- [Accueil](${absoluteUrl("/")}): le service, les questions fréquentes, devenir transporteur
- [Trajets fréquents](${absoluteUrl("/transport")}): les routes sur lesquelles des clients ont publié des demandes, avec le nombre de demandes et le budget habituel
- [Calcul du volume d'un déménagement en m³](${absoluteUrl("/calcul-volume-demenagement")}): calculateur gratuit, avec les dimensions de chaque meuble
- [Inventaire de déménagement](${absoluteUrl("/inventaire-demenagement")}): liste en ligne, modèle Excel et PDF gratuits, et ce que la douane demande
- [Calcul du mètre plancher](${absoluteUrl("/calcul-metre-plancher")}): calculateur gratuit pour palettes (longueur × largeur ÷ 2,4), avec tableau
- [Calcul du poids volumétrique](${absoluteUrl("/calcul-poids-volumetrique")}): calculateur gratuit pour colis (÷ 5 000) et pour la route (333 kg par m³)
- [Étiquettes de cartons à imprimer](${absoluteUrl("/etiquettes-carton-demenagement")}): étiquettes de déménagement gratuites, numérotées, une couleur par pièce
- [Tous les outils gratuits](${absoluteUrl("/outils-gratuits")})
- [Guides](${absoluteUrl("/blog")}): conseils pour préparer un transport (texte intégral : ${absoluteUrl("/llms-full.txt")})
- [Devenir transporteur](${absoluteUrl("/devenir-transporteur")}): ce que fait un transporteur sur Expeditop, ce qu'il faut pour déposer un dossier
- [Comment les transporteurs sont vérifiés](${absoluteUrl("/verification")})
- [Pour les maisons de vente et leurs acheteurs](${absoluteUrl("/auction-houses")}): le réseau de transporteurs derrière Expedion
- [Aide et questions fréquentes](${absoluteUrl("/help")})
- [Nous contacter](${absoluteUrl("/contact")}): ${supportEmail()}
- [Conditions générales d'utilisation](${absoluteUrl("/terms")})
- [Politique de confidentialité](${absoluteUrl("/privacy")})
- [Mentions légales](${absoluteUrl("/legal-notice")})
- [Journal des versions](${absoluteUrl("/changelog")})

## Guides
${guides()}

## In English
${SITE_NAME} is a French marketplace for moving items, furniture and home moves, in France and abroad. A customer posts a request for free, vetted carriers send their price, and the customer pays only when accepting an offer. Support: ${supportEmail()}.
`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
