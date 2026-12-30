import type { Article } from "../types";

export const article: Article = {
  slug: "faire-transporter-une-moto-ou-un-scooter",
  title: "Faire transporter une moto ou un scooter : la préparation complète",
  description:
    "Moto achetée loin, en panne ou envoyée en vacances : papiers, carburant, batterie, points d'arrimage et photos à prévoir avant de la confier.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Une moto roule, mais il y a de bonnes raisons de ne pas la conduire : elle est en panne, vous l'avez achetée à l'autre bout du pays, ou elle n'est pas encore assurée à votre nom. Bien préparée, elle se transporte sans une rayure.",
  blocks: [
    { type: "h2", text: "Les informations que le transporteur attend" },
    {
      type: "ul",
      items: [
        "La **marque, le modèle et le poids** : ils figurent dans le manuel et sur la carte grise.",
        "Si elle **roule, freine et tourne** : une moto bloquée se charge autrement.",
        "La **hauteur et la largeur** avec les rétroviseurs, le top-case et la bulle.",
        "L'**accès** au départ et à l'arrivée : cave, cour, rue en pente, parking à faible hauteur.",
        "La présence des **clés** et d'un antivol de direction.",
      ],
    },
    {
      type: "p",
      text: "Une moto pèse souvent entre 100 et 300 kg. Sous-estimer le poids peut faire venir un véhicule sans rampe adaptée.",
    },
    { type: "h2", text: "La préparer la veille" },
    {
      type: "ol",
      items: [
        "Lavez-la : une rayure se voit sur une moto propre, pas sous la boue.",
        "Photographiez les quatre côtés, le compteur et les défauts existants.",
        "Laissez peu de carburant dans le réservoir, et vérifiez qu'il ne fuit pas.",
        "Retirez ce qui bouge : sacoches, top-case, GPS, antivol accroché au cadre.",
        "Repliez ou démontez les rétroviseurs s'ils dépassent.",
        "Coupez l'alarme : elle se déclenche au premier virage et vide la batterie.",
      ],
    },
    {
      type: "p",
      text: "Pour un modèle électrique, demandez au transporteur ce qu'il accepte pour la batterie, et suivez la notice du constructeur.",
    },
    { type: "h2", text: "Comment une moto se tient dans un véhicule" },
    {
      type: "p",
      text: "La roue avant est bloquée dans un sabot ou contre une paroi. Des sangles à cliquet tirent vers l'avant et vers le bas, des deux côtés, et compriment un peu la fourche. Elles s'accrochent à des parties solides, comme les tés de fourche ou le cadre, avec des boucles souples pour ne pas marquer. On n'accroche rien au guidon chromé, aux carénages ni aux repose-pieds du passager.",
    },
    {
      type: "p",
      text: "La béquille latérale ne suffit pas : elle se replie si la moto avance. Demandez dans vos échanges comment la moto sera tenue. Un transporteur habitué répond en une phrase.",
    },
    { type: "h2", text: "Les papiers à prévoir" },
    {
      type: "p",
      text: "La moto est une marchandise pendant le transport : elle n'a pas à rouler. Gardez une copie de la carte grise, et si elle vient d'être achetée, le certificat de cession signé. Remettez les clés en main propre et notez-le. Pour un achat à distance, notre guide sur [la livraison d'un meuble acheté d'occasion](/blog/faire-livrer-un-meuble-achete-d-occasion) donne la même méthode pour organiser le retrait avec un vendeur.",
    },
    {
      type: "callout",
      title: "Sur EXPEDITOP",
      text: "Le transporteur photographie l'objet au retrait et à la livraison, avec l'heure et le lieu. Vos propres photos de la veille complètent ce constat. [Publier une demande](/create).",
    },
  ],
  faq: [
    {
      question: "Faut-il vider le réservoir d'une moto avant le transport ?",
      answer:
        "Il n'est pas nécessaire de le vider complètement dans la plupart des cas, mais laissez-en peu. Demandez au transporteur, car certains ont leurs propres règles.",
    },
    {
      question: "Peut-on transporter une moto qui ne démarre pas ?",
      answer:
        "Oui, si vous le dites dans la demande. Précisez si les roues tournent et si la direction se débloque : il faut parfois un treuil ou une personne de plus.",
    },
    {
      question: "Une moto peut-elle voyager couchée ?",
      answer:
        "Évitez. L'huile, le carburant et l'acide de certaines batteries peuvent couler, et les carénages portent le poids. Elle voyage debout et sanglée.",
    },
  ],
  related: ["comparer-les-offres-de-transport", "objet-abime-a-la-livraison-les-bons-reflexes", "mesurer-et-peser-un-objet-a-transporter"],
  ctaTitle: "Moto à transporter",
};
