import type { Article } from "../types";

export const article: Article = {
  slug: "faire-transporter-un-piano",
  title: "Faire transporter un piano : ce qui change par rapport à un meuble",
  description:
    "Poids, équilibre, escaliers, accord : ce qu'il faut savoir avant de faire déplacer un piano droit ou un piano à queue, et quoi préciser dans une demande de transport.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "Un piano n'est pas un meuble comme un autre : il est lourd, déséquilibré, et fragile de l'intérieur. Le déplacer s'improvise mal. Voici ce qui compte, et ce qu'il faut dire dès la demande pour recevoir des offres sérieuses.",
  blocks: [
    { type: "h2", text: "Pourquoi un piano est un cas à part" },
    {
      type: "ul",
      items: [
        "**Le poids.** Un piano droit pèse couramment plus de 200 kg, un piano à queue davantage encore, et cette masse n'est pas répartie uniformément.",
        "**La fragilité cachée.** Les cordes, la mécanique et la table d'harmonie souffrent des chocs et des inclinaisons brutales, même si l'extérieur n'a rien.",
        "**Les passages.** Un piano passe rarement dans un escalier étroit à virage sans matériel adapté ni équipe suffisante.",
      ],
    },
    { type: "h2", text: "Ce que le transporteur doit savoir" },
    {
      type: "p",
      text: "Dans votre demande, précisez le type de piano (droit, demi-queue, quart de queue), la marque et le modèle si vous les connaissez, et son poids approximatif. Indiquez surtout les accès : étages, ascenseur ou non, escalier droit ou tournant, largeur des portes, marches à l'entrée. Ce sont ces informations qui déterminent le nombre de personnes et le matériel.",
    },
    {
      type: "p",
      text: "Ajoutez des photos du piano et des passages difficiles. Pour comprendre comment relever ces informations, lisez [le guide sur les mesures et le poids](/blog/mesurer-et-peser-un-objet-a-transporter).",
    },
    { type: "h2", text: "La préparation" },
    {
      type: "ol",
      items: [
        "Fermez le couvercle du clavier et, si possible, verrouillez-le.",
        "Dégagez le chemin : meubles, tapis, plantes, tout ce qui peut gêner le portage.",
        "Laissez le transporteur choisir comment protéger l'instrument : c'est son métier, et une protection mal posée peut abîmer la finition.",
        "Prévoyez des personnes disponibles pour aider si nécessaire, et signalez-le dans la demande.",
      ],
    },
    { type: "h2", text: "L'accord après le déplacement" },
    {
      type: "p",
      text: "Même transporté avec soin, un piano se désaccorde sous l'effet des variations de température et d'humidité du trajet. Il est d'usage de laisser l'instrument s'acclimater quelques semaines avant de le faire accorder. Prévoyez cette intervention ; elle ne relève pas du transport.",
    },
    {
      type: "callout",
      title: "Avant d'accepter une offre",
      text: "Demandez au transporteur s'il a déjà déplacé des pianos, avec quel matériel, et ce que sa garantie couvre pour un objet de cette valeur. Un transporteur expérimenté répond sans difficulté. Voir [les points à vérifier avant d'accepter](/blog/comparer-les-offres-de-transport).",
    },
  ],
  faq: [
    {
      question: "Un piano peut-il être transporté dans un simple utilitaire ?",
      answer:
        "Cela dépend du modèle et du matériel disponible. L'important est de signaler le piano dans la demande, pour que seuls des transporteurs équipés et expérimentés répondent.",
    },
    {
      question: "Faut-il faire accorder un piano après un déménagement ?",
      answer:
        "Il est d'usage de le laisser s'acclimater quelques semaines, puis de le faire accorder. Le transport lui-même ne l'accorde pas.",
    },
    {
      question: "Que préciser pour un piano dans une demande ?",
      answer:
        "Le type, la marque si connue, le poids approximatif, les étages, la présence d'un ascenseur, la forme de l'escalier et la largeur des passages, avec des photos.",
    },
  ],
  related: ["emballer-un-meuble-pour-le-transport", "transporter-un-lot-achete-aux-encheres", "comparer-les-offres-de-transport"],
  ctaTitle: "Piano à transporter",
};
