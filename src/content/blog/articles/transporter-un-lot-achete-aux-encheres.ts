import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-lot-achete-aux-encheres",
  title: "Transporter un lot acheté aux enchères : mode d'emploi",
  description:
    "Vous avez remporté un meuble, un tableau ou un objet de collection en salle des ventes ou en ligne : délai d'enlèvement, retrait, protection et transport, ce qu'il faut organiser et dans quel ordre.",
  category: "encheres",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "L'enchère remportée n'est que la moitié du chemin : il faut aller chercher le lot, souvent vite, et le faire arriver intact. Une salle des ventes ne livre pas toujours. Voici comment s'organiser.",
  blocks: [
    { type: "h2", text: "Commencez par les conditions de retrait" },
    {
      type: "p",
      text: "Avant tout, lisez les conditions de la vente : jours et horaires de retrait, délai pour récupérer le lot, éventuels frais de garde au-delà de ce délai. Beaucoup de maisons de vente fixent un délai court après l'adjudication. Votre transporteur doit pouvoir venir dans cette fenêtre, ce qui détermine la date de votre demande.",
    },
    { type: "h2", text: "Les informations à réunir" },
    {
      type: "ul",
      items: [
        "le **nom et l'adresse** de la maison de vente et le **numéro de lot** ;",
        "les **horaires de retrait** et la personne ou le service à contacter ;",
        "les **dimensions et le poids** de l'objet : le catalogue les mentionne souvent, sinon demandez ;",
        "l'**état** de l'objet et des photos du catalogue, qui servent de référence ;",
        "le **règlement du lot** : certaines maisons exigent le paiement avant de remettre l'objet, et un mandataire doit parfois présenter une procuration.",
      ],
    },
    { type: "h2", text: "Faire retirer le lot par un transporteur" },
    {
      type: "p",
      text: "Vous n'avez pas besoin d'être présent si vous donnez au transporteur de quoi se faire remettre le lot : référence, adresse, horaires, et si besoin un justificatif de paiement ou une procuration. Dites-le dans votre demande et vérifiez auprès de la maison de vente ce qu'elle exige.",
    },
    {
      type: "p",
      text: "Le retrait est le moment où l'on constate l'état de l'objet. Faites-le photographier sur place, avant chargement ([le guide d'emballage](/blog/emballer-un-meuble-pour-le-transport) explique quoi montrer). Sur EXPEDITOP, le transporteur photographie l'objet au retrait et à la livraison, avec l'heure et le lieu.",
    },
    { type: "h2", text: "Objets de valeur : ce qui change" },
    {
      type: "p",
      text: "Pour un tableau, une pièce de collection ou un meuble ancien, déclarez la valeur au transporteur et demandez ce que sa garantie couvre pour un objet de ce prix ([points à vérifier](/blog/comparer-les-offres-de-transport)). Précisez la fragilité et, si besoin, le type de protection attendu.",
    },
    {
      type: "callout",
      title: "Vous êtes une maison de vente ?",
      text: "Expeditop est le réseau de transporteurs derrière Expedion : l'acheteur accepte un devis de transport dans Expedion, et si aucun transporteur n'a pris la course sous 48 heures, elle est transmise à ce réseau. Voir [la page dédiée aux maisons de vente](/auction-houses).",
    },
    { type: "h2", text: "Dans quel ordre faire les choses" },
    {
      type: "ol",
      items: [
        "Relever les conditions de retrait et la date limite.",
        "Réunir dimensions, poids et photos du lot.",
        "Publier la demande avec le lieu de retrait, la date limite et vos contraintes d'accès.",
        "Choisir une offre dont le créneau tient dans le délai de retrait.",
        "Confirmer avec la maison de vente la personne qui se présentera.",
      ],
    },
  ],
  faq: [
    {
      question: "Puis-je faire récupérer mon lot sans être présent ?",
      answer:
        "Souvent oui, si le transporteur a de quoi se faire remettre le lot (référence, justificatif de paiement, procuration si la maison de vente l'exige). Vérifiez ses conditions avant.",
    },
    {
      question: "Que faire si le délai de retrait est très court ?",
      answer:
        "Publiez votre demande tout de suite avec la date limite : les transporteurs voient l'urgence et répondent avec des créneaux qui en tiennent compte.",
    },
    {
      question: "Qui assure un objet de valeur pendant le transport ?",
      answer:
        "Le transporteur, sous sa propre assurance. Déclarez la valeur et demandez ce que sa garantie couvre pour un objet de ce prix.",
    },
  ],
  related: ["comparer-les-offres-de-transport", "emballer-un-meuble-pour-le-transport", "faire-transporter-un-piano"],
  ctaTitle: "Lot acheté aux enchères",
};
