import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-une-cave-a-vin",
  title: "Transporter une cave à vin : debout ou couchée ?",
  description:
    "Vider les bouteilles, garder la cave à vin debout, attendre avant de rebrancher : les précautions pour déménager l'appareil et le vin.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Une cave à vin est un appareil de froid : elle voyage debout, vide et sanglée, puis elle attend avant d'être rebranchée. Les bouteilles, elles, voyagent à part. Voici comment faire pour les deux.",
  blocks: [
    { type: "h2", text: "Debout, toujours si possible" },
    {
      type: "p",
      text: "Comme dans un réfrigérateur, le compresseur contient de l'huile. Si l'appareil est couché, elle peut passer dans le circuit de froid. Choisissez donc un véhicule plus haut que la cave. Pour une grande cave de 1,80 m, un petit fourgon ne suffit pas : le guide [quel camion pour déménager](/blog/quel-camion-pour-demenager) donne des hauteurs.",
    },
    {
      type: "p",
      text: "Si vous ne pouvez vraiment pas faire autrement, cherchez dans la notice si le fabricant l'accepte, et sur quel côté.",
    },
    { type: "h2", text: "Combien de temps attendre avant de la rebrancher ?" },
    {
      type: "p",
      text: "La notice de votre modèle passe avant tout. À défaut, voici un repère publié pour les caves à vin, et un autre pour les réfrigérateurs, dont le principe est le même :",
    },
    {
      type: "ul",
      items: [
        "[Boulanger](https://www.boulanger.com/aide/guide/entretenir-cave-a-vin) : laisser la cave reposer à la verticale au moins 24 heures après un transport.",
        "[Liebherr](https://www.liebherr.com/fr-fr/refrigerateurs-congelateurs/comment-demenager-refrigerateur-congelateur-8294694), pour ses réfrigérateurs : 48 heures après un transport à l'horizontale.",
      ],
    },
    {
      type: "p",
      text: "Attendez ensuite que la température soit stable avant de remettre les bouteilles.",
    },
    { type: "h2", text: "Préparer l'appareil" },
    {
      type: "ol",
      items: [
        "Sortez toutes les bouteilles. Une cave pleine est trop lourde, et les clayettes ne sont pas faites pour les secousses.",
        "Débranchez-la, puis laissez-la revenir à température, porte ouverte.",
        "Séchez l'intérieur et videz le bac à condensats s'il y en a un.",
        "Retirez les clayettes en bois ou fixez-les, et emballez-les à part.",
        "Fermez la porte avec une sangle ou un ruban qui ne laisse pas de colle.",
        "Protégez la porte vitrée avec un carton rigide et une couverture.",
        "Notez le réglage de température pour le retrouver à l'arrivée.",
      ],
    },
    {
      type: "p",
      text: "Portez-la avec un diable et une sangle, sans la pencher plus que nécessaire. Ne la soulevez jamais par la poignée ni par la porte.",
    },
    { type: "h2", text: "Et le vin ?" },
    {
      type: "p",
      text: "Le vin craint la chaleur, le gel et les chocs, dans cet ordre. Quelques règles simples :",
    },
    {
      type: "ul",
      items: [
        "utilisez des cartons à bouteilles avec séparations, et ne les remplissez pas au-delà de ce que vous pouvez porter ;",
        "gardez les bouteilles à bouchon de liège couchées si le trajet dure plusieurs jours ; pour quelques heures, debout convient ;",
        "évitez un véhicule laissé au soleil ou une nuit de gel ;",
        "laissez reposer les vieux vins quelque temps avant de les ouvrir ;",
        "faites une liste avec photo avant le départ.",
      ],
    },
    {
      type: "p",
      text: "Une collection de valeur mérite une question précise au transporteur et à votre assureur : le vin n'est pas toujours couvert comme un meuble.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "La marque et le modèle, la hauteur, le poids à vide, la porte vitrée ou non, l'étage, et « à transporter debout, vide ». Indiquez séparément le nombre de cartons de vin. Voir aussi [mesurer et peser un objet](/blog/mesurer-et-peser-un-objet-a-transporter). [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on transporter une cave à vin pleine ?",
      answer:
        "Non. Le poids des bouteilles déforme les clayettes, et une seule casse suffit pour tout tacher. Videz-la, même pour un trajet de quelques rues.",
    },
    {
      question: "Que faire si la cave a voyagé couchée ?",
      answer:
        "Remettez-la debout dès l'arrivée et laissez-la reposer aussi longtemps que la notice le demande. Sans notice, comptez un à deux jours avant de la rebrancher.",
    },
    {
      question: "Une cave à vin encastrée se transporte-t-elle de la même façon ?",
      answer:
        "Oui, une fois dévissée du meuble. Prenez des photos des fixations, gardez les vis dans un sachet et mesurez la niche d'arrivée avant de partir.",
    },
  ],
  related: [
    "transporter-un-refrigerateur-ou-un-lave-linge",
    "quel-camion-pour-demenager",
    "emballer-un-meuble-pour-le-transport",
  ],
  ctaTitle: "Cave à vin à transporter",
};
