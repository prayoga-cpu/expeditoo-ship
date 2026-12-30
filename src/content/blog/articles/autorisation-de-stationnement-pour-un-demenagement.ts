import type { Article } from "../types";

export const article: Article = {
  slug: "autorisation-de-stationnement-pour-un-demenagement",
  title: "Autorisation de stationnement pour un déménagement : comment faire",
  description:
    "Délais à Paris, Toulouse, Nice et Strasbourg, panneaux, monte-meuble : comment demander une autorisation de stationnement pour un déménagement.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Le jour d'un déménagement, une place devant la porte vaut une heure de portage. Pour la réserver, il faut le plus souvent demander une autorisation à la mairie, puis poser des panneaux soi-même. Le délai change d'une ville à l'autre : c'est la première chose à vérifier.",
  blocks: [
    { type: "h2", text: "Quand faut-il une autorisation ?" },
    {
      type: "p",
      text: "Occuper la voie publique demande un **permis de stationnement**. [La fiche officielle](https://www.justice.fr/fiche/permis-stationnement-permission-voirie) cite le camion de déménagement et le monte-meubles parmi les cas concernés. Une camionnette garée sur une place ordinaire, dans les règles, n'en a pas besoin. Il vous faut en revanche une réponse de la mairie si vous voulez :",
    },
    {
      type: "ul",
      items: [
        "réserver une ou plusieurs places ;",
        "vous arrêter sur un trottoir, une livraison ou une voie de circulation ;",
        "bloquer la rue ;",
        "installer un monte-meuble.",
      ],
    },
    { type: "h2", text: "Les délais dans quatre villes" },
    {
      type: "p",
      text: "Relevés sur les sites des mairies le 30 décembre 2026. Vérifiez-les avant de compter dessus.",
    },
    {
      type: "ul",
      items: [
        "[Paris](https://www.paris.fr/pages/faq-demenagements-4404) : au moins 15 jours avant. L'autorisation est nécessaire pour un monte-meubles, hors des places payantes, ou au-delà de six heures au même endroit. La Ville ne réserve pas la place pour vous.",
        "[Toulouse](https://metropole.toulouse.fr/demarches/demenagement-demander-un-arrete-de-circulation-ou-stationnement) : 5 jours ouvrés avant pour une place, jusqu'à 10 jours si la circulation est gênée.",
        "[Nice](https://www.nice.fr/fr/demenagements) : 5 jours ouvrés sur un emplacement autorisé, 7 jours ouvrés sur un trottoir, une voie de circulation ou en zone piétonne.",
        "[Strasbourg](https://www.strasbourg.eu/fr/demenagement-autorisation-stationnement) : au moins 7 jours avant, avec une procédure simplifiée pour les déménagements.",
      ],
    },
    {
      type: "p",
      text: "Dans une autre commune, cherchez « déménagement stationnement » sur le site de la mairie, ou appelez le service de la voirie. Demandez trois semaines à l'avance si vous le pouvez.",
    },
    { type: "h2", text: "Faire la demande" },
    {
      type: "ol",
      items: [
        "Notez l'adresse exacte, la date, les heures, la longueur du véhicule et son immatriculation si vous la connaissez.",
        "Faites une demande par adresse : le départ et l'arrivée dépendent parfois de deux mairies.",
        "Précisez si un monte-meuble sera utilisé.",
        "Déposez la demande en ligne ou par e-mail, et gardez l'accusé de réception.",
        "Demandez si l'occupation est payante, et comment la régler.",
      ],
    },
    { type: "h2", text: "Poser les panneaux à temps" },
    {
      type: "p",
      text: "L'autorisation seule ne libère pas la place. Dans beaucoup de villes, c'est à vous de louer et de poser les panneaux d'interdiction de stationner. Le délai compte : au moins **24 heures avant à Toulouse**, au plus tard **72 heures avant à Strasbourg**. Ces deux villes demandent aussi de faire constater ou de déclarer la pose à la police municipale. Sans cette étape, une voiture gênante risque de ne pas être enlevée.",
    },
    {
      type: "p",
      text: "Prenez une photo des panneaux avec la date, et placez l'autorisation derrière le pare-brise le jour venu.",
    },
    { type: "h2", text: "Et si la demande arrive trop tard ?" },
    {
      type: "ul",
      items: [
        "Garez deux voitures devant la porte la veille, dans les règles, et libérez les places à l'arrivée du camion.",
        "Choisissez un véhicule plus court, qui entre dans une place ordinaire.",
        "Décalez le chargement vers une heure calme.",
        "Prévenez le transporteur de la distance de portage : elle change son temps de travail.",
      ],
    },
    {
      type: "callout",
      title: "Qui s'en occupe ?",
      text: "Un déménageur fait parfois la demande pour vous ; un transporteur ne le fait pas par défaut. Posez la question dans la messagerie avant d'accepter une offre, et indiquez dans [votre demande](/create) si la place sera réservée. Le [calculateur de volume](/calcul-volume-demenagement) aide à prévoir la taille du véhicule.",
    },
  ],
  faq: [
    {
      question: "L'autorisation est-elle payante ?",
      answer:
        "Cela dépend de la ville et de l'emplacement. Certaines facturent les places payantes à la journée, d'autres non. Le tarif figure sur la page de la mairie.",
    },
    {
      question: "Peut-on réserver une place avec des chaises ou des cartons ?",
      answer:
        "Non. Sans autorisation, vous occupez la voie publique sans droit, et personne n'est obligé de respecter votre barrage.",
    },
    {
      question: "Que faire si une voiture occupe la place réservée ?",
      answer:
        "Montrez l'autorisation à la police municipale. Elle peut agir si les panneaux ont été posés et déclarés dans le délai demandé.",
    },
  ],
  related: [
    "petit-demenagement-utilitaire-ou-transporteur",
    "quel-camion-pour-demenager",
    "mesurer-et-peser-un-objet-a-transporter",
  ],
  ctaTitle: "Petit déménagement",
};
