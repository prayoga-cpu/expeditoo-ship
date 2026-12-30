import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-des-plantes",
  title: "Déménager des plantes : arrosage, emballage et trajet",
  description:
    "Quand arroser, comment emballer les pots, protéger du froid et placer les grandes plantes dans le véhicule : déménager ses plantes sans les perdre.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Une plante supporte mal trois choses pendant un déménagement : le froid, le noir prolongé et une terre détrempée qui se renverse. Avec un peu de préparation, même un grand ficus arrive en bon état.",
  blocks: [
    { type: "h2", text: "La semaine d'avant" },
    {
      type: "ol",
      items: [
        "Triez : donnez les plantes malades ou trop grandes pour le nouveau logement.",
        "Coupez les feuilles sèches et les tiges cassées.",
        "Arrosez deux ou trois jours avant le départ, pas la veille. La terre doit être fraîche, mais pas trempée.",
        "Vérifiez l'absence d'insectes, qui passeraient d'une plante à l'autre dans le véhicule.",
        "Si un pot en terre est lourd ou fragile, placez la plante dans un pot en plastique pour le voyage.",
      ],
    },
    { type: "h2", text: "Emballer selon la taille" },
    {
      type: "ul",
      items: [
        "**Petites plantes :** dans un carton ouvert, serrées les unes contre les autres, avec du papier entre les pots.",
        "**Plantes moyennes :** un carton par pot, avec des trous sur les côtés. Le pot doit être calé au fond.",
        "**Grandes plantes :** attachez les branches vers le haut avec un lien souple, puis entourez le feuillage d'un drap ou de papier.",
        "**Cactus :** papier journal épais autour des épines, et gants pour vous.",
        "**Pots vides :** emballés comme de la vaisselle, un par un.",
      ],
    },
    {
      type: "p",
      text: "Couvrez la terre d'un film ou d'un papier, attaché autour du tronc : c'est ce qui évite de retrouver le terreau dans les cartons. Écrivez « haut » et « plante » sur deux côtés.",
    },
    { type: "h2", text: "Le froid, premier danger en hiver" },
    {
      type: "p",
      text: "La plupart des plantes d'intérieur viennent de régions chaudes. [Un spécialiste cité par Noovo Moi](https://www.noovomoi.ca/style-et-maison/plantes-et-jardin/comment-demenager-plantes.html) explique que très peu d'entre elles aiment une température sous 12 °C, et que certaines peuvent mourir après quelques minutes sous 5 °C.",
    },
    {
      type: "p",
      text: "En hiver, chargez-les en dernier et sortez-les en premier. Chauffez la voiture avant. En été, c'est l'inverse : un véhicule fermé au soleil devient très vite trop chaud, alors ne les y laissez pas pendant la pause.",
    },
    { type: "h2", text: "Votre voiture ou le camion ?" },
    {
      type: "p",
      text: "Quand il y a de la place, emmenez les plantes fragiles dans votre voiture. Un camion n'est ni chauffé ni éclairé à l'arrière. Pour un trajet court, une grande plante y voyage très bien si elle est calée debout, contre une paroi, loin des meubles qui pourraient basculer.",
    },
    {
      type: "p",
      text: "Pour les arbres en bac d'une terrasse, le poids décide : un grand bac rempli de terre humide peut peser plus de cent kilos. Pesez ou estimez, et signalez-le. Le guide [mesurer et peser un objet](/blog/mesurer-et-peser-un-objet-a-transporter) donne une méthode.",
    },
    { type: "h2", text: "À l'arrivée" },
    {
      type: "ul",
      items: [
        "Déballez les plantes le jour même.",
        "Placez-les à une lumière proche de celle qu'elles avaient.",
        "Attendez que la terre sèche un peu avant d'arroser.",
        "Ne rempotez pas tout de suite : laissez-leur quelques semaines.",
      ],
    },
    {
      type: "p",
      text: "Quelques feuilles qui tombent sont normales. La plante s'adapte à une nouvelle lumière.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Le nombre de plantes, la hauteur de la plus grande, le diamètre et le poids des bacs, et si le trajet se fait en hiver. Ajoutez une photo. [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Combien de temps une plante peut-elle rester dans le noir ?",
      answer:
        "Un ou deux jours ne posent pas de problème à la plupart des plantes d'intérieur. Au-delà, ouvrez les cartons et donnez-leur de la lumière.",
    },
    {
      question: "Peut-on coucher une grande plante ?",
      answer:
        "Pour un trajet court, oui, si elle ne tient pas debout. Attachez les branches, retenez la terre avec un film et calez le pot pour qu'il ne roule pas.",
    },
    {
      question: "Un transporteur accepte-t-il les plantes ?",
      answer:
        "Cela dépend de chacun. Signalez-les dès la demande : le transporteur vous dira s'il peut les prendre et comment les protéger du froid.",
    },
  ],
  related: [
    "emballer-un-meuble-pour-le-transport",
    "checklist-demenagement",
    "mesurer-et-peser-un-objet-a-transporter",
  ],
  ctaTitle: "Plantes et pots à transporter",
};
