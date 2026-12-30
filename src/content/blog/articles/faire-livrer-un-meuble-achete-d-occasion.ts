import type { Article } from "../types";

export const article: Article = {
  slug: "faire-livrer-un-meuble-achete-d-occasion",
  title: "Meuble acheté sur Leboncoin loin de chez vous : comment le faire livrer",
  description:
    "Le vendeur est à l'autre bout de la France et ne livre pas : l'ordre des étapes, les questions à lui poser et comment organiser le retrait sans y aller.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Vous avez trouvé le bon buffet ou le bon canapé, mais il est à plusieurs heures de route et l'annonce dit « à venir chercher ». Il reste possible de l'acheter sans se déplacer, à condition de faire les choses dans l'ordre : se renseigner, chiffrer le transport, puis seulement conclure l'achat.",
  blocks: [
    { type: "h2", text: "1. Vérifier si l'annonce propose une livraison" },
    {
      type: "p",
      text: "Certains sites d'annonces proposent leur propre livraison, avec des limites de poids et de taille qui changent selon les formules. Regardez d'abord si l'option apparaît sur l'annonce et si votre meuble y entre. Pour une armoire, un canapé d'angle ou un lot de plusieurs meubles, il faut souvent un transporteur.",
    },
    { type: "h2", text: "2. Poser les bonnes questions au vendeur" },
    {
      type: "ul",
      items: [
        "Les dimensions exactes, pieds et poignées compris, et le poids s'il le connaît.",
        "L'étage, l'ascenseur, la largeur de l'escalier et la possibilité de se garer devant.",
        "Ce qui se démonte, et s'il peut le démonter avant le retrait.",
        "Des photos récentes de chaque face, avec les défauts.",
        "Les jours et heures où il peut remettre le meuble à quelqu'un d'autre que vous.",
        "S'il peut aider à porter jusqu'au véhicule.",
      ],
    },
    {
      type: "p",
      text: "La dernière réponse compte plus qu'il n'y paraît : un vendeur disponible plusieurs jours et prêt à donner un coup de main rend le transport plus simple, donc souvent moins cher.",
    },
    { type: "h2", text: "3. Connaître le prix du transport avant d'acheter" },
    {
      type: "p",
      text: "C'est l'erreur la plus courante : payer le meuble, puis découvrir que le transport coûte plus que lui. Demandez au vendeur s'il accepte de vous le garder quelques jours, publiez votre demande avec les informations qu'il vous a données, puis additionnez les deux montants. Notre guide sur [ce qui fait le prix du transport d'un meuble](/blog/prix-du-transport-d-un-meuble) explique quoi ajuster si le total est trop élevé.",
    },
    { type: "h2", text: "4. Payer le vendeur avec prudence" },
    {
      type: "p",
      text: "Vous achetez un objet que vous n'avez pas vu. Privilégiez le paiement prévu par le site d'annonces quand il existe, gardez les échanges dans sa messagerie et méfiez-vous d'un vendeur qui presse, refuse d'envoyer d'autres photos ou demande un virement vers un compte à un autre nom que le sien. Si vous connaissez quelqu'un sur place, une visite de dix minutes vaut toutes les photos.",
    },
    {
      type: "callout",
      title: "L'achat et le transport sont deux choses séparées",
      text: "EXPEDITOP s'occupe du transport, pas de la vente. Le prix du meuble, son état et sa conformité à l'annonce se règlent entre vous et le vendeur. Ne demandez pas au transporteur d'expertiser le meuble ni de le payer à votre place.",
    },
    { type: "h2", text: "5. Organiser le retrait sans être présent" },
    {
      type: "p",
      text: "Dans votre demande, l'adresse de retrait est celle du vendeur. Vous pouvez y ajouter **le nom et le téléphone de la personne à demander sur place**, au départ comme à l'arrivée. Prévenez ensuite le vendeur : le jour, le créneau, le nom du transporteur et ce qu'il doit remettre.",
    },
    {
      type: "ul",
      items: [
        "Envoyez au vendeur la liste de ce qui part : meuble, étagères, clés, visserie dans un sachet fermé.",
        "Demandez-lui de vider les tiroirs et de retirer les vitres ou les plateaux de verre pour les emballer à part.",
        "Convenez avec le transporteur, dans la messagerie, de qui protège le meuble. Voir [comment emballer un meuble](/blog/emballer-un-meuble-pour-le-transport).",
      ],
    },
    { type: "h2", text: "6. Contrôler à la réception" },
    {
      type: "p",
      text: "Sur EXPEDITOP, des photos sont prises au retrait et à la livraison, avec l'heure et le lieu. Comparez-les au meuble qui arrive et aux photos de l'annonce, avant que le transporteur ne reparte. Une rayure déjà visible au retrait concerne le vendeur ; un choc apparu pendant le trajet concerne le transporteur. Dans ce second cas, suivez [les bons réflexes en cas de dommage](/blog/objet-abime-a-la-livraison-les-bons-reflexes).",
    },
  ],
  faq: [
    {
      question: "Le vendeur doit-il être présent au retrait ?",
      answer:
        "Oui, lui ou quelqu'un à sa place : le meuble se remet de la main à la main. Indiquez dans la demande le nom et le téléphone de la personne que le transporteur doit demander.",
    },
    {
      question: "Puis-je publier une demande avant d'avoir acheté le meuble ?",
      answer:
        "Oui. Publier est gratuit et vous ne payez qu'en acceptant une offre. Précisez que l'achat n'est pas encore conclu, et n'acceptez une offre qu'une fois d'accord avec le vendeur sur la date.",
    },
    {
      question: "Que se passe-t-il si le meuble ne correspond pas à l'annonce ?",
      answer:
        "C'est une question entre vous et le vendeur, ou le site où vous l'avez acheté. Demandez des photos récentes avant de payer, et regardez les photos du retrait dès qu'elles sont prises.",
    },
  ],
  related: [
    "envoyer-ou-transporter-un-velo",
    "prix-du-transport-d-un-meuble",
    "transporter-un-canape",
    "emballer-un-meuble-pour-le-transport",
  ],
  ctaTitle: "Meuble acheté d'occasion à récupérer",
};
