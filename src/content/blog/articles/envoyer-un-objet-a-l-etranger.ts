import type { Article } from "../types";

export const article: Article = {
  slug: "envoyer-un-objet-a-l-etranger",
  title: "Envoyer un meuble ou un objet à l'étranger : ce qu'il faut préparer",
  description:
    "Dans l'Union européenne ou hors Union, avec un transporteur qui fait déjà la route : les questions à se poser et les informations à donner pour faire transporter un objet de France vers l'étranger.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "Faire transporter un objet par-delà une frontière ajoute des questions que l'on n'a pas sur un trajet national : formalités, durée, valeur déclarée, accès à l'arrivée. Elles se règlent bien quand on les anticipe.",
  blocks: [
    { type: "h2", text: "Dans l'Union européenne" },
    {
      type: "p",
      text: "Entre pays de l'Union européenne, les marchandises circulent en principe sans formalités douanières. Il n'y a pas de passage en douane pour un meuble acheté ou déménagé d'un pays à l'autre. Les questions qui restent sont pratiques : la distance, les accès au départ et à l'arrivée, et un créneau où quelqu'un est présent aux deux bouts.",
    },
    { type: "h2", text: "Hors Union européenne" },
    {
      type: "p",
      text: "Pour un envoi vers ou depuis un pays hors de l'Union (le Royaume-Uni et la Suisse, par exemple), des formalités douanières s'appliquent : déclaration, document décrivant la marchandise et sa valeur, et parfois des droits et taxes selon la nature et la valeur de l'objet. Les règles changent et varient selon la situation. Renseignez-vous avant de publier votre demande, sur le site officiel de la douane ([douane.gouv.fr](https://www.douane.gouv.fr)) ou auprès de celle du pays d'arrivée.",
    },
    { type: "h2", text: "Ce qu'il faut donner dans votre demande" },
    {
      type: "ul",
      items: [
        "le **pays et la ville** de départ et d'arrivée, précisés dans le formulaire ;",
        "une **description exacte** de l'objet, avec dimensions et poids ([comment les relever](/blog/mesurer-et-peser-un-objet-a-transporter)) ;",
        "la **valeur** de l'objet, utile pour la douane hors Union et pour évaluer ce qu'une garantie doit couvrir ;",
        "les **accès** aux deux adresses (étages, ascenseur, distance de stationnement) ;",
        "des **dates souples** quand c'est possible : un transporteur qui a déjà un trajet prévu vers la bonne destination est le plus à même de répondre.",
      ],
    },
    { type: "h2", text: "Le bon réflexe : les trajets déjà prévus" },
    {
      type: "p",
      text: "Sur une longue distance, le transporteur qui fait déjà la route est souvent celui qui propose le meilleur compromis, parce que votre objet voyage dans un véhicule qui roule de toute façon. Les transporteurs déclarent sur EXPEDITOP les trajets qu'ils font régulièrement ou ponctuellement ; vous pouvez voir lesquels correspondent à votre trajet depuis votre demande. Voir aussi [les trajets les plus demandés](/transport).",
    },
    {
      type: "callout",
      title: "À vérifier avant d'accepter",
      text: "Demandez au transporteur s'il a l'habitude du pays concerné, ce qu'il prévoit pour les formalités éventuelles, et ce que sa garantie couvre hors de France. Voir [les points à comparer](/blog/comparer-les-offres-de-transport).",
    },
  ],
  faq: [
    {
      question: "Y a-t-il une douane entre deux pays de l'Union européenne ?",
      answer:
        "En principe non : les marchandises y circulent librement. Les formalités concernent les envois vers ou depuis un pays hors de l'Union.",
    },
    {
      question: "Qui s'occupe des formalités douanières ?",
      answer:
        "Cela se convient avec le transporteur avant d'accepter l'offre. Précisez-le dans votre demande et vérifiez les règles applicables auprès de la douane.",
    },
    {
      question: "Peut-on préciser un pays dans une demande de transport ?",
      answer:
        "Oui : le formulaire permet de choisir le pays de départ et celui d'arrivée, avec le format d'adresse correspondant.",
    },
  ],
  related: ["faire-transporter-un-meuble", "comparer-les-offres-de-transport", "mesurer-et-peser-un-objet-a-transporter"],
  ctaTitle: "Objet à envoyer à l'étranger",
};
