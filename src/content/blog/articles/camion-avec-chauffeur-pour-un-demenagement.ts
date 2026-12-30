import type { Article } from "../types";

export const article: Article = {
  slug: "camion-avec-chauffeur-pour-un-demenagement",
  title: "Camion avec chauffeur : la solution entre location et déménageur",
  description:
    "Ce que comprend un camion avec chauffeur, qui porte les meubles, les papiers à vérifier et les questions à poser avant de réserver.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Louer un camion avec chauffeur, c'est garder la main sur les cartons sans avoir à conduire. Un professionnel vient avec son véhicule, vous chargez ensemble ou de votre côté, et il fait la route. C'est souvent le bon milieu entre la location simple et le déménageur complet.",
  blocks: [
    { type: "h2", text: "Ce qui est compris, et ce qui ne l'est pas" },
    {
      type: "p",
      text: "Le mot « chauffeur » ne veut pas dire « porteur ». C'est le malentendu le plus fréquent. Trois formules existent :",
    },
    {
      type: "ul",
      items: [
        "**Conduite seule :** le chauffeur roule, vous chargez et déchargez.",
        "**Avec aide au chargement :** le chauffeur porte avec vous. Il faut être au moins deux.",
        "**Avec un ou plusieurs porteurs :** une équipe s'occupe de tout, vous préparez les cartons.",
      ],
    },
    {
      type: "p",
      text: "Faites écrire la formule choisie dans l'offre ou dans la messagerie. Précisez aussi qui fournit les sangles, les couvertures et le diable.",
    },
    { type: "h2", text: "Quand est-ce le bon choix ?" },
    {
      type: "ul",
      items: [
        "vous n'êtes pas à l'aise au volant d'un grand véhicule ;",
        "le trajet est un aller simple, et vous ne voulez pas ramener un camion vide ;",
        "des amis peuvent porter, mais personne ne veut conduire ;",
        "vous déménagez d'une ville à l'autre et un transporteur fait déjà la route.",
      ],
    },
    {
      type: "p",
      text: "Pour quelques kilomètres avec beaucoup de bras, la location seule reste souvent plus simple. Le guide [utilitaire ou transporteur](/blog/petit-demenagement-utilitaire-ou-transporteur) compare les deux.",
    },
    { type: "h2", text: "Vérifier que le chauffeur est en règle" },
    {
      type: "p",
      text: "Transporter les biens d'autrui contre paiement est une activité réglementée, même avec un petit fourgon. [Bpifrance Création](https://bpifrance-creation.fr/activites-reglementees/demenageur) résume les obligations : autorisation d'exercer, inscription au registre des entreprises de transport par route, et licence. Pour un déménagement, l'entreprise établit aussi une **lettre de voiture**, qui indique les parties, les biens et les adresses.",
    },
    {
      type: "p",
      text: "Avant de réserver, demandez :",
    },
    {
      type: "ol",
      items: [
        "le nom de l'entreprise et son numéro SIREN ;",
        "une attestation d'assurance pour les marchandises transportées ;",
        "la licence de transport, dont une copie doit être à bord du véhicule ;",
        "ce que couvre la garantie en cas de casse, et la marche à suivre.",
      ],
    },
    {
      type: "p",
      text: "[Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F14128) rappelle qu'un déménageur professionnel est responsable en cas de perte ou de casse, et que vous pouvez vérifier son inscription au registre. Un particulier payé en espèces n'offre rien de tout cela, et vous exposez votre propre responsabilité.",
    },
    { type: "h2", text: "Préparer pour gagner du temps" },
    {
      type: "p",
      text: "Le temps du chauffeur compte. Tout ce qui est prêt à son arrivée réduit la durée :",
    },
    {
      type: "ul",
      items: [
        "cartons fermés, étiquetés, et rassemblés près de la porte ;",
        "meubles démontés, vis dans un sachet scotché au meuble ;",
        "place de stationnement prévue, voir [l'autorisation de la mairie](/blog/autorisation-de-stationnement-pour-un-demenagement) ;",
        "ascenseur réservé si l'immeuble le permet.",
      ],
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Le volume, trouvé avec le [calculateur](/calcul-volume-demenagement), les deux adresses, les étages, le nombre de personnes qui porteront, et la formule voulue : conduite seule ou aide au chargement. Plusieurs transporteurs peuvent alors vous répondre avec leur prix et leur véhicule. [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on monter dans le camion avec le chauffeur ?",
      answer:
        "Demandez-le avant. Cela dépend du nombre de places et de l'assurance du transporteur. Prévoyez un autre moyen de vous rendre à l'arrivée, par sécurité.",
    },
    {
      question: "Le chauffeur porte-t-il les meubles ?",
      answer:
        "Seulement si c'est prévu dans l'offre. Un meuble lourd demande deux personnes : indiquez combien vous serez à chaque adresse.",
    },
    {
      question: "Comment comparer plusieurs offres ?",
      answer:
        "Regardez la même chose dans chacune : volume du véhicule, nombre de personnes, durée prévue, assurance et date. Voir [comparer les offres de transport](/blog/comparer-les-offres-de-transport).",
    },
  ],
  related: [
    "petit-demenagement-utilitaire-ou-transporteur",
    "quel-camion-pour-demenager",
    "comparer-les-offres-de-transport",
  ],
  ctaTitle: "Déménagement avec camion et chauffeur",
};
