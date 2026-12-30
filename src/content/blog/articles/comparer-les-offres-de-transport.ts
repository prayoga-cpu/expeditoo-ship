import type { Article } from "../types";

export const article: Article = {
  slug: "comparer-les-offres-de-transport",
  title: "Comparer des offres de transporteurs : 7 points à vérifier avant d'accepter",
  description:
    "Le prix n'est qu'un critère : créneaux, véhicule, profil, assurance, ce qui est inclus. Les 7 points à vérifier avant d'accepter une offre de transport.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-30",
  lead:
    "Vous avez reçu plusieurs offres pour le même transport, avec des prix différents. Le moins cher n'est pas toujours le plus adapté, et le plus cher n'est pas forcément mieux. Voici ce qu'il faut regarder, dans l'ordre.",
  blocks: [
    { type: "h2", text: "1. Le prix, et ce qu'il comprend" },
    {
      type: "p",
      text: "Deux prix ne se comparent que s'ils couvrent la même chose. Vérifiez si le portage, le démontage, les étages et l'attente sont compris, ou facturés en plus. Un prix qui paraît bas peut ne pas inclure le portage. Sur EXPEDITOP, le prix de l'offre et les frais de service s'affichent avant que vous ne payiez : vous voyez le total avant d'accepter. Pour comprendre les écarts, voir [ce qui fait le prix du transport d'un meuble](/blog/prix-du-transport-d-un-meuble).",
    },
    { type: "h2", text: "2. Les créneaux proposés" },
    {
      type: "p",
      text: "Le transporteur indique les jours et les moments de la journée où il peut venir chercher l'objet. Regardez surtout s'ils correspondent aux vôtres : une offre excellente sur un créneau où vous n'êtes pas là ne vous sert à rien. Un transporteur qui propose plusieurs créneaux vous laisse le choix.",
    },
    { type: "h2", text: "3. Le véhicule" },
    {
      type: "p",
      text: "Chaque offre désigne le véhicule qui fera la course. Comparez-le à votre objet : un véhicule trop juste est un risque, un véhicule démesuré est un coût que vous payez sans en avoir besoin. En cas de doute, posez la question dans la messagerie avant d'accepter.",
    },
    { type: "h2", text: "4. Le profil du transporteur" },
    {
      type: "p",
      text: "Regardez la note laissée par d'autres clients. Tous les transporteurs ont passé un contrôle d'identité, de SIRET, d'assurance et de véhicule avant leur première offre ([le détail ici](/verification)), mais l'expérience et la régularité se lisent dans la note. Vous êtes de l'autre côté ? Voir [comment devenir transporteur occasionnel](/blog/devenir-transporteur-occasionnel).",
    },
    { type: "h2", text: "5. Le message qui accompagne l'offre" },
    {
      type: "p",
      text: "Un transporteur sérieux répond à ce que vous avez demandé : il reprend vos étages, vos contraintes, vos horaires. Un message générique, sans rapport avec votre demande, est un signal. Une réponse précise indique qu'il a lu et qu'il a compris.",
    },
    { type: "h2", text: "6. Ce qui est couvert en cas de dommage" },
    {
      type: "p",
      text: "Demandez-le avant d'accepter, quelle que soit la plateforme. EXPEDITOP met en relation : le transport lui-même est réalisé par le transporteur, sous sa propre assurance et sa propre responsabilité. Les transporteurs doivent justifier d'une garantie marchandises transportées. Pour un objet de forte valeur, demandez ce qu'elle couvre exactement.",
    },
    { type: "h2", text: "7. La possibilité de négocier" },
    {
      type: "p",
      text: "Vous pouvez répondre à une offre par un prix différent : le transporteur accepte, garde son prix ou propose autre chose. C'est normal et attendu, surtout si un autre transporteur vous a proposé moins pour la même prestation. Soyez simplement réaliste sur ce qu'un trajet demande.",
    },
    {
      type: "callout",
      title: "Le prix le plus bas ne gagne jamais seul",
      text: "Sur EXPEDITOP, aucune offre n'est retenue automatiquement, pas même la moins chère. C'est vous qui choisissez, et vous ne payez qu'à ce moment-là.",
    },
    { type: "h2", text: "Une règle simple" },
    {
      type: "p",
      text: "Écartez d'abord les offres qui ne conviennent pas (créneau, véhicule, message hors sujet), puis comparez les prix entre celles qui restent. C'est dans cet ordre qu'on évite de payer moins pour un service qui ne convient pas.",
    },
  ],
  faq: [
    {
      question: "Dois-je toujours choisir l'offre la moins chère ?",
      answer:
        "Non. Le meilleur choix est l'offre la moins chère parmi celles qui conviennent : bon créneau, véhicule adapté, message précis, transporteur bien noté.",
    },
    {
      question: "Quand paie-t-on ?",
      answer:
        "À l'acceptation d'une offre, jamais avant. Le prix de l'offre et les frais de service sont affichés avant le paiement.",
    },
    {
      question: "Peut-on discuter avec le transporteur avant d'accepter ?",
      answer:
        "Oui, par la messagerie de la demande. C'est le bon endroit pour vérifier un détail du véhicule, de l'accès ou de ce qui est inclus.",
    },
  ],
  related: ["faire-transporter-une-moto-ou-un-scooter", "faire-transporter-un-meuble", "objet-abime-a-la-livraison-les-bons-reflexes", "mesurer-et-peser-un-objet-a-transporter"],
  ctaTitle: "Transport à comparer",
};
