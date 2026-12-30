import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-aquarium",
  title: "Déménager un aquarium : poissons, eau et filtre, étape par étape",
  description:
    "Garder 60 % de l'eau, protéger les bactéries du filtre, emballer les poissons : les étapes pour déménager un aquarium sans perdre son équilibre.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Déménager un aquarium, c'est déplacer trois choses différentes : une cuve en verre, des poissons, et des bactéries que l'on ne voit pas. Les poissons voyagent avec vous. La cuve vide peut être confiée à un transporteur.",
  blocks: [
    { type: "h2", text: "Pourquoi il ne faut jamais transporter un aquarium plein" },
    {
      type: "p",
      text: "Un litre d'eau pèse un kilo. Une cuve de 240 litres contient donc près de 240 kg d'eau, sans compter le verre, le sable et les pierres. Le verre et les joints ne sont pas faits pour être soulevés avec ce poids, et l'eau qui bouge les fatigue encore plus.",
    },
    {
      type: "p",
      text: "Le fabricant JBL, dont [la liste de contrôle](https://www.jbl.de/fr/blog/detail/434?country=fr) détaille chaque étape, conseille de garder le sol et les racines en place quand c'est possible, mais de retirer l'eau.",
    },
    { type: "h2", text: "Quelques semaines et quelques jours avant" },
    {
      type: "ul",
      items: [
        "Choisissez le nouvel emplacement : loin d'un radiateur, du soleil direct et d'un passage.",
        "Vérifiez que le meuble et le sol supportent le poids de l'aquarium rempli.",
        "Comparez l'eau du robinet des deux adresses avec un test.",
        "Rassemblez des bidons à couvercle, des sacs à poissons, une boîte isotherme et deux épuisettes.",
        "Arrêtez de nourrir les poissons au moins douze heures avant de les attraper.",
      ],
    },
    { type: "h2", text: "Le jour du départ" },
    {
      type: "ol",
      items: [
        "Débranchez le chauffage et le filtre.",
        "Remplissez des bidons propres avec **au moins 60 % de l'eau** de l'aquarium. Elle resservira à l'arrivée.",
        "Occupez-vous du filtre tout de suite. Selon JBL, ses bactéries commencent à mourir après trente minutes : videz l'eau, pressez les mousses dans l'ancienne eau et gardez-les humides, avec de l'air.",
        "Attrapez les poissons quand le niveau a baissé, et séparez les espèces.",
        "Remplissez chaque sac d'un tiers d'eau et de deux tiers d'air, puis placez-les dans la boîte isotherme.",
        "Aspirez le reste de l'eau. Retirez les pierres et le décor qui pourraient tomber sur le verre.",
      ],
    },
    {
      type: "p",
      text: "Si le trajet dure plus de deux heures, JBL conseille d'emporter de l'eau de l'aquarium pour en changer la moitié dans les sacs en route.",
    },
    { type: "h2", text: "Protéger la cuve" },
    {
      type: "p",
      text: "Posez-la sur une planche rigide plus grande qu'elle, avec une couche de mousse. JBL recommande cette planche à partir de 120 cm de long, surtout si le sol reste dedans. Couvrez les plantes de papier humide et fermez le dessus avec du film. La cuve voyage à plat, jamais posée sur un petit côté, et rien ne se pose dessus.",
    },
    { type: "h2", text: "À l'arrivée" },
    {
      type: "p",
      text: "Installez l'aquarium en premier, avant les cartons. Remettez l'ancienne eau, rebranchez le filtre, puis complétez avec de l'eau à la bonne température. Laissez les sacs flotter et ajoutez l'eau du bac petit à petit avant de libérer les poissons. Surveillez l'eau pendant les jours qui suivent.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Les dimensions de la cuve et du meuble, le poids à vide, la présence de sable ou non, et « verre, à transporter à plat ». Précisez que les poissons voyagent avec vous. Voir aussi comment [mesurer et peser un objet](/blog/mesurer-et-peser-un-objet-a-transporter). [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on déplacer un aquarium sans le vider ?",
      answer:
        "De quelques centimètres sur le même meuble, parfois, pour un très petit bac. Pour le porter ou le mettre dans un véhicule, non : il faut retirer l'eau et les poissons.",
    },
    {
      question: "Combien de temps les poissons peuvent-ils rester dans un sac ?",
      answer:
        "Cela dépend de l'espèce, de la température et de l'espace. Faites le trajet le plus court possible, et demandez conseil à votre animalerie pour un long voyage ou un bac récifal.",
    },
    {
      question: "Le transporteur peut-il prendre les poissons ?",
      answer:
        "Prévoyez de les emmener vous-même. Ils ont besoin d'une température stable et d'une personne qui les connaît, alors que la cuve et le meuble peuvent voyager dans un utilitaire.",
    },
  ],
  related: [
    "transporter-un-miroir-ou-un-tableau",
    "emballer-un-meuble-pour-le-transport",
    "petit-demenagement-utilitaire-ou-transporteur",
  ],
  ctaTitle: "Aquarium à transporter",
};
