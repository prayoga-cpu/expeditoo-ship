import type { Article } from "../types";

export const article: Article = {
  slug: "devenir-transporteur-occasionnel",
  title: "Rentabiliser vos trajets : devenir transporteur occasionnel",
  description:
    "Vous faites déjà la route avec un véhicule utilitaire : ce qu'il faut pour proposer vos trajets à des clients, ce qui est vérifié, comment fonctionne la candidature et comment répondre à une demande.",
  category: "transporteurs",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "Si vous conduisez régulièrement un véhicule adapté entre deux villes, une partie de ces trajets peut être mise à profit. Voici comment cela fonctionne sur EXPEDITOP, ce qu'il faut réunir, et ce que cela implique.",
  blocks: [
    { type: "h2", text: "Le principe" },
    {
      type: "p",
      text: "Des clients publient des demandes de transport : un meuble, un objet volumineux, parfois un déménagement. Vous y répondez en proposant un prix, des créneaux de retrait et le véhicule que vous utiliserez. Le client choisit parmi les offres. Vous pouvez aussi déclarer les trajets que vous faites déjà, pour que les clients dont la demande correspond puissent vous contacter.",
    },
    { type: "h2", text: "Ce qu'il faut pour candidater" },
    {
      type: "ul",
      items: [
        "une **pièce d'identité** en cours de validité, et le permis correspondant au véhicule ;",
        "un **numéro SIRET** : un indépendant qui transporte des marchandises pour autrui en France en possède un. Un extrait KBIS n'est pas demandé ;",
        "une **assurance transport** (garantie marchandises transportées) à votre nom, valide et maintenue à jour ;",
        "un **véhicule** : immatriculation, capacité et type. Un seul suffit.",
      ],
    },
    {
      type: "p",
      text: "Ces éléments sont vérifiés par l'équipe avant votre première offre : la validation n'est jamais automatique. Le détail est sur la page [comment les transporteurs sont vérifiés](/verification).",
    },
    { type: "h2", text: "Vos obligations en tant qu'indépendant" },
    {
      type: "p",
      text: "Transporter des marchandises pour le compte d'autrui est une activité réglementée : selon le véhicule (notamment son poids total autorisé en charge) et le type de transport, des conditions d'accès à la profession ou des inscriptions peuvent s'appliquer. EXPEDITOP ne vous dispense d'aucune de ces obligations. Renseignez-vous auprès de votre chambre de commerce et d'industrie ou de la DREAL de votre région, et vérifiez la couverture de votre assurance pour cet usage.",
    },
    { type: "h2", text: "Répondre à une demande : ce qui fait la différence" },
    {
      type: "ol",
      items: [
        "**Lisez toute la demande** : étages, ascenseur, passages, date limite. Répondez à ce qui est demandé.",
        "**Proposez plusieurs créneaux** quand vous le pouvez : le client choisit celui qui lui convient.",
        "**Fixez un prix que vous tiendrez**, en tenant compte des étages et du portage. Un prix honnête évite les litiges au retrait.",
        "**Écrivez un message précis**, qui reprend les contraintes du client. C'est ce qui rassure.",
        "**Photographiez l'objet** au retrait et à la livraison : l'application ajoute l'heure et le lieu, ce qui vous protège autant que le client.",
      ],
    },
    { type: "h2", text: "Mettre vos trajets en avant" },
    {
      type: "p",
      text: "Dans « Mes trajets », déclarez la route que vous faites, de façon régulière ou à des dates précises. Un interrupteur du formulaire décide s'ils sont visibles : quand ils le sont, un client dont la demande suit votre trajet peut vous trouver et vous écrire. Il ne voit que votre note, les deux villes du trajet et vos prochains passages, jamais une adresse ni une position précise. Vous pouvez le désactiver à tout moment.",
    },
    {
      type: "callout",
      title: "Pour commencer",
      text: "Créez un compte, ouvrez « Devenir chauffeur » et déposez vos documents. Voir aussi [les trajets les plus demandés](/transport) pour repérer les routes où des clients publient des demandes.",
    },
  ],
  faq: [
    {
      question: "Faut-il être professionnel pour devenir transporteur sur EXPEDITOP ?",
      answer:
        "Il faut un numéro SIRET, c'est-à-dire exercer en indépendant ou en entreprise. Un auto-entrepreneur convient ; un extrait KBIS n'est pas demandé.",
    },
    {
      question: "Combien de temps dure la validation du dossier ?",
      answer:
        "Un opérateur examine les documents ; la validation n'est jamais automatique. Un dossier complet et lisible se traite plus vite.",
    },
    {
      question: "Mes trajets sont-ils visibles par les clients ?",
      answer:
        "Seulement si l'interrupteur de visibilité est activé sur le trajet, ce que vous pouvez changer à tout moment. Un client ne voit alors que votre note, les deux villes et vos prochains passages, jamais une adresse.",
    },
  ],
  related: ["comparer-les-offres-de-transport", "objet-abime-a-la-livraison-les-bons-reflexes", "faire-transporter-un-meuble"],
};
