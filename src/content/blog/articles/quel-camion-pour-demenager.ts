import type { Article } from "../types";

export const article: Article = {
  slug: "quel-camion-pour-demenager",
  title: "Quel camion pour déménager ? Volume et dimensions utiles",
  description:
    "Fourgon de 6, 12 ou 20 m³ : dimensions intérieures, charge utile et exemples par logement pour choisir le bon camion de déménagement.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Pour choisir un camion, le nombre de pièces ne suffit pas. Deux T2 peuvent demander deux véhicules différents. Il faut regarder le volume de vos affaires, la longueur du plus grand meuble, et la charge que le véhicule a le droit de porter.",
  blocks: [
    { type: "h2", text: "Quelle taille pour quel logement ?" },
    {
      type: "p",
      text: "Voici ce que donne notre [calculateur de volume](/calcul-volume-demenagement) pour ses exemples de logements, avec une marge de chargement de 15 %. Ce sont des exemples : un logement très rempli demande plus.",
    },
    {
      type: "ul",
      items: [
        "**Studio :** environ 7 m³, donc un fourgon de 9 m³.",
        "**Deux pièces :** environ 13,5 m³, donc un camion de 20 m³. Un 12 m³ peut suffire si vous avez peu de meubles.",
        "**Trois pièces :** environ 22,5 m³, donc un 20 m³ bien trié ou deux voyages.",
        "**Maison de trois chambres :** environ 37,5 m³. Deux gros chargements, ou un déménageur.",
      ],
    },
    {
      type: "p",
      text: "Au-delà de 20 m³, prévoyez deux voyages ou un camion plus grand, souvent conduit par un professionnel.",
    },
    { type: "h2", text: "Les dimensions intérieures" },
    {
      type: "p",
      text: "Le nom « 20 m³ » ne dit pas si votre canapé entre. Les chiffres changent d'un modèle à l'autre ; voici ceux que publie un loueur, à vérifier sur la fiche du véhicule réservé :",
    },
    {
      type: "ul",
      items: [
        "[Fourgon de 12 m³](https://location.carrefour.fr/bien-louer/quelle-dimension-utilitaires-pour-demenager) : environ 3,55 m de long, 1,80 m de large et 1,82 m de haut.",
        "[Camion de 20 m³](https://location.carrefour.fr/vehicule/20M3) : environ 4,20 m de long, 2,00 m de large et 2,10 m de haut.",
      ],
    },
    {
      type: "p",
      text: "La différence qui surprend est la hauteur. Un réfrigérateur de 1,85 m tient debout dans la caisse d'un 20 m³, mais pas dans ce 12 m³. Regardez aussi la hauteur **extérieure** : un 20 m³ ne passe pas dans la plupart des parkings couverts.",
    },
    { type: "h2", text: "Le poids, la limite que l'on oublie" },
    {
      type: "p",
      text: "Un camion peut être à moitié vide et déjà trop lourd. La **charge utile** est inscrite sur la fiche du véhicule. Pour un 20 m³, elle va d'environ 700 kg à 1 400 kg selon le modèle. Un hayon la réduit, car il pèse lui-même plusieurs centaines de kilos.",
    },
    {
      type: "p",
      text: "Les livres, la vaisselle, le carrelage et l'électroménager font vite monter le total. Vingt cartons de livres de 20 kg pèsent déjà 400 kg. Si vous en avez beaucoup, comptez le poids avant le volume.",
    },
    { type: "h2", text: "Le hayon : utile ou non ?" },
    {
      type: "p",
      text: "Un hayon est une plateforme qui monte et descend à l'arrière. Il est précieux pour un lave-linge, un réfrigérateur ou un piano, et si vous êtes peu nombreux. Pour des cartons et des meubles démontés, une rampe et un diable suffisent.",
    },
    { type: "h2", text: "Choisir en quatre questions" },
    {
      type: "ol",
      items: [
        "Quel est votre volume, avec une marge ?",
        "Quel est l'objet le plus long, et le plus haut ? Voir [mesurer et peser un objet](/blog/mesurer-et-peser-un-objet-a-transporter).",
        "Quel poids total, à peu près ?",
        "Le véhicule peut-il se garer devant les deux adresses ? Pour réserver une place, voir [l'autorisation de stationnement](/blog/autorisation-de-stationnement-pour-un-demenagement).",
      ],
    },
    {
      type: "p",
      text: "Entre deux tailles, prenez la plus grande. Un second aller-retour coûte plus de temps et de carburant que quelques mètres cubes vides.",
    },
    {
      type: "callout",
      title: "Ne pas conduire du tout",
      text: "Pour quelques meubles ou une longue distance, un transporteur vient avec son véhicule et vous évite l'aller-retour à vide. Comparez les deux solutions dans [louer un utilitaire ou passer par un transporteur](/blog/petit-demenagement-utilitaire-ou-transporteur). [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on conduire un camion de 20 m³ avec le permis B ?",
      answer:
        "Oui, quand son poids total autorisé en charge ne dépasse pas 3,5 tonnes, ce qui est le cas des 20 m³ proposés aux particuliers. Vérifiez aussi l'âge et l'ancienneté de permis demandés par le loueur.",
    },
    {
      question: "Un canapé d'angle entre-t-il dans un fourgon de 12 m³ ?",
      answer:
        "En général oui, une fois séparé en deux parties. Mesurez la plus longue et comparez-la à la longueur intérieure du véhicule.",
    },
    {
      question: "Vaut-il mieux un grand camion ou deux voyages ?",
      answer:
        "Pour quelques kilomètres, deux voyages avec un petit véhicule restent possibles. Dès que la distance augmente, un seul chargement est presque toujours plus simple.",
    },
  ],
  related: [
    "petit-demenagement-utilitaire-ou-transporteur",
    "mesurer-et-peser-un-objet-a-transporter",
    "autorisation-de-stationnement-pour-un-demenagement",
  ],
  ctaTitle: "Petit déménagement",
};
