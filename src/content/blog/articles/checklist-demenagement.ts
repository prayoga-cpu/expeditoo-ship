import type { Article } from "../types";

export const article: Article = {
  slug: "checklist-demenagement",
  title: "Checklist de déménagement : quoi faire, semaine par semaine",
  description:
    "Préavis, cartons, compteurs, changement d'adresse, assurance : la liste des démarches d'un déménagement, de deux mois avant au lendemain.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2027-01-02",
  lead:
    "Un déménagement échoue rarement sur les meubles. Il coince sur un préavis envoyé trop tard, un contrat oublié ou une place de parking occupée. Voici les étapes dans l'ordre, avec les démarches officielles.",
  blocks: [
    {
      type: "p",
      text: "Les points administratifs viennent de la page [« Je déménage en France »](https://www.service-public.gouv.fr/particuliers/vosdroits/F14128) de Service Public, qui s'adapte à votre situation en quelques questions.",
    },
    { type: "h2", text: "Deux à trois mois avant" },
    {
      type: "ul",
      items: [
        "Locataire : donnez congé au propriétaire. Le préavis est de **un ou trois mois** selon le cas.",
        "Demandez à votre employeur si votre convention collective prévoit un congé pour déménagement.",
        "Triez pièce par pièce. Ce qui part avant n'est ni emballé, ni porté, ni payé.",
        "Si vos enfants changent d'école, commencez l'inscription.",
        "Listez vos meubles et vos cartons avec le [modèle d'inventaire](/inventaire-demenagement) : il servira aussi à l'arrivée.",
        "Estimez votre volume avec le [calculateur](/calcul-volume-demenagement) et choisissez : [location, chauffeur](/blog/camion-avec-chauffeur-pour-un-demenagement) ou déménageur.",
      ],
    },
    { type: "h2", text: "Un mois avant" },
    {
      type: "ul",
      items: [
        "Réservez le véhicule ou acceptez une offre de transport.",
        "Demandez l'[autorisation de stationnement](/blog/autorisation-de-stationnement-pour-un-demenagement) si vous voulez une place réservée.",
        "Prévenez la banque, l'assurance et l'opérateur internet. Si votre opérateur n'a pas d'offre à la nouvelle adresse, vous pouvez demander la résiliation sans frais.",
        "Souscrivez l'assurance du nouveau logement. Elle est obligatoire pour un locataire.",
        "Rassemblez des cartons, et commencez par ce qui sert le moins.",
      ],
    },
    { type: "h2", text: "Deux semaines avant" },
    {
      type: "ul",
      items: [
        "Faites la **déclaration de changement d'adresse** en ligne : une seule opération prévient plusieurs organismes, dont la CPAM, les impôts, la Caf, France Travail et EDF.",
        "Organisez l'électricité, le gaz et l'eau des deux logements.",
        "Demandez à La Poste de faire suivre votre courrier ; ce service est payant.",
        "Démontez ce qui n'est plus utilisé : bibliothèques, armoires, lits d'appoint.",
        "Confirmez l'heure et les adresses avec le transporteur.",
      ],
    },
    { type: "h2", text: "La veille et le jour même" },
    {
      type: "ol",
      items: [
        "Videz et dégivrez le [réfrigérateur](/blog/transporter-un-refrigerateur-ou-un-lave-linge), vidangez le lave-linge.",
        "Préparez un carton « première nuit » : draps, chargeurs, papier toilette, outils, médicaments.",
        "Gardez avec vous les papiers, les bijoux, les clés et l'ordinateur.",
        "Relevez les compteurs et prenez-les en photo dans les deux logements.",
        "Faites le tour de chaque pièce, cave et balcon compris.",
        "Faites l'état des lieux et donnez votre nouvelle adresse.",
      ],
    },
    { type: "h2", text: "Dans les semaines qui suivent" },
    {
      type: "ul",
      items: [
        "Changez l'adresse sur la **carte grise**. Pour un véhicule en leasing, c'est l'organisme prêteur qui s'en charge.",
        "Inscrivez-vous sur les listes électorales de votre nouvelle commune : le changement d'adresse en ligne ne suffit pas.",
        "Vérifiez l'état des meubles livrés, et réagissez vite en cas de dommage.",
        "Avec au moins trois enfants, demandez la prime de déménagement à la Caf ou à la MSA **dans les six mois**.",
        "Locataire : si l'état des lieux de sortie est conforme, le dépôt de garantie doit revenir dans le mois.",
      ],
    },
    {
      type: "callout",
      title: "Imprimer cette liste",
      text: "Utilisez la fonction d'impression de votre navigateur : la page se lit bien sur papier. Cochez au fur et à mesure, et notez une date en face de chaque ligne. Pour le transport, [publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Faut-il changer l'adresse du permis de conduire ?",
      answer:
        "Non, ce n'est pas obligatoire. Pour la carte grise, en revanche, il faut faire la démarche.",
    },
    {
      question: "Combien de temps à l'avance réserver un transporteur ?",
      answer:
        "Dès que la date est sûre. Les fins de mois, les week-ends et l'été sont les périodes les plus demandées.",
    },
    {
      question: "Existe-t-il une aide pour payer un déménagement ?",
      answer:
        "Selon votre situation : la Caf ou la MSA à partir de trois enfants, le Fonds de solidarité pour le logement, votre employeur ou votre caisse de retraite. Service Public détaille chaque cas.",
    },
  ],
  related: [
    "petit-demenagement-utilitaire-ou-transporteur",
    "quel-camion-pour-demenager",
    "autorisation-de-stationnement-pour-un-demenagement",
  ],
  ctaTitle: "Déménagement",
};
