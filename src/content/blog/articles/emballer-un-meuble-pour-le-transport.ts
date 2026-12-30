import type { Article } from "../types";

export const article: Article = {
  slug: "emballer-un-meuble-pour-le-transport",
  title: "Comment protéger un meuble ou un objet fragile pendant le transport",
  description:
    "Matériel, méthode, erreurs courantes : emballer un meuble, un miroir, un tableau ou de la vaisselle pour qu'ils arrivent entiers, photos comprises.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "La plupart des dommages ne viennent pas d'un accident de la route, mais de frottements, de chocs au portage et de pièces qui bougent dans le véhicule. Une protection simple, bien posée, évite l'essentiel.",
  blocks: [
    { type: "h2", text: "Le matériel de base" },
    {
      type: "ul",
      items: [
        "**Couvertures de déménagement ou vieux draps épais** : elles protègent les surfaces sans les marquer, et se réutilisent.",
        "**Film étirable** pour tenir les couvertures en place et fermer les portes et tiroirs. Ne le posez jamais directement sur un bois vernis ou ciré : il peut marquer la finition.",
        "**Carton plat ou plaques de mousse** pour les angles, les plateaux de verre et les faces fragiles.",
        "**Papier bulle** pour les petits objets, les poignées et les pieds démontés.",
        "**Ruban adhésif large**, des sangles et quelques sacs pour ranger la visserie.",
      ],
    },
    { type: "h2", text: "Meubles : la méthode en cinq gestes" },
    {
      type: "ol",
      items: [
        "**Vider et bloquer.** Retirez le contenu des tiroirs et des portes. Immobilisez ce qui reste : un tiroir qui coulisse en route abîme le meuble.",
        "**Démonter ce qui dépasse.** Pieds, étagères amovibles, portes lourdes. Mettez la visserie dans un sac, et collez le sac sur le meuble lui-même pour qu'il ne se perde pas.",
        "**Protéger les angles.** Les angles sont ce qui prend les coups au portage : carton plié ou mousse, tenu par du ruban.",
        "**Couvrir.** Une couverture sur chaque face exposée, tenue par du film étirable passé autour de la couverture, pas autour du bois.",
        "**Marquer le sens.** Écrivez « haut », « fragile » ou « ne pas coucher » sur le film. Un transporteur ne devine pas quel côté résiste.",
      ],
    },
    { type: "h2", text: "Objets fragiles : miroirs, tableaux, vaisselle" },
    {
      type: "p",
      text: "Un miroir ou un tableau voyage debout, sur le chant, jamais couché sous d'autres charges. Protégez-le entre deux plaques de carton rigide, scellez les bords, et collez un grand X de ruban sur la vitre : en cas de casse, les éclats restent maintenus.",
    },
    {
      type: "p",
      text: "La vaisselle et les objets en verre s'emballent un à un, avec du papier, puis se calent dans un carton plein, sans espace libre. Un carton qui bouge quand on le secoue est un carton mal calé. Mettez les plus lourds en bas.",
    },
    { type: "h2", text: "Pianos, objets très lourds, antiquités" },
    {
      type: "p",
      text: "Ne vous improvisez pas. Pour un piano ou un objet de grande valeur, signalez-le clairement dans votre demande : le transporteur doit savoir à l'avance ce qu'il aura à porter et avec quel matériel. Voir [notre guide sur le transport d'un piano](/blog/faire-transporter-un-piano).",
    },
    { type: "h2", text: "Photographiez avant le départ" },
    {
      type: "p",
      text: "Prenez des photos de l'objet emballé et non emballé, sous plusieurs angles, en montrant les défauts existants. Elles servent de référence si l'état à l'arrivée est contesté. Sur EXPEDITOP, le transporteur photographie aussi l'objet au retrait et à la livraison, et chaque photo porte l'heure et le lieu.",
    },
    {
      type: "callout",
      title: "Le réflexe qui évite les litiges",
      text: "Une photo de l'objet avant le départ et une photo à l'arrivée valent mieux que n'importe quelle discussion après coup. Voir [les bons réflexes en cas de dommage](/blog/objet-abime-a-la-livraison-les-bons-reflexes).",
    },
  ],
  faq: [
    {
      question: "Faut-il tout emballer soi-même ?",
      answer:
        "Cela dépend de ce que le transporteur propose. Précisez dans votre demande si vous attendez une protection ou un emballage, car cela change le travail à prévoir. À défaut, préparez l'objet vous-même avant son arrivée.",
    },
    {
      question: "Peut-on filmer un meuble avec du film étirable directement sur le bois ?",
      answer:
        "Mieux vaut l'éviter sur un bois vernis, ciré ou peint : le film peut marquer la finition. Posez d'abord une couverture ou du papier, puis le film autour.",
    },
    {
      question: "Comment protéger une télévision ou un écran ?",
      answer:
        "Dans son carton d'origine si vous l'avez gardé, sinon dans une couverture épaisse et un carton rigide, debout, jamais couché sous d'autres charges. Évitez de presser sur la dalle.",
    },
  ],
  related: ["transporter-des-plantes", "transporter-un-miroir-ou-un-tableau", "transporter-un-matelas", 
    "faire-transporter-un-piano",
    "objet-abime-a-la-livraison-les-bons-reflexes",
    "mesurer-et-peser-un-objet-a-transporter",
  ],
  ctaTitle: "Objet fragile à transporter",
};
