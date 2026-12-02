import type { Article } from "../types";

export const article: Article = {
  slug: "objet-abime-a-la-livraison-les-bons-reflexes",
  title: "Objet abîmé à la livraison : les bons réflexes",
  description:
    "Constater, photographier, noter les réserves, prévenir dans les délais : la marche à suivre quand un meuble ou un objet arrive endommagé, et pourquoi un délai court s'applique en droit du transport.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-02",
  lead:
    "Un objet arrive rayé, fissuré ou cassé. Ce que vous faites dans les premières minutes et les premiers jours décide largement de ce que vous pourrez obtenir ensuite. Voici les gestes à connaître, à titre d'information générale.",
  blocks: [
    {
      type: "callout",
      title: "Information, pas conseil juridique",
      text: "Ce guide résume des règles générales du transport de marchandises en France. Votre situation peut relever de règles différentes ; en cas de doute ou de litige important, vérifiez sur [service-public.fr](https://www.service-public.fr) ou consultez un professionnel du droit.",
    },
    { type: "h2", text: "À la livraison : constater avant de laisser partir le transporteur" },
    {
      type: "ol",
      items: [
        "**Regardez l'objet devant le transporteur**, avant qu'il ne reparte, plutôt que de le déballer plus tard.",
        "**Photographiez** l'état constaté, sous plusieurs angles, avec un plan large puis des gros plans du dommage.",
        "**Notez des réserves précises** sur le document de livraison ou dans le suivi de la course : « rayure de 20 cm sur le côté gauche », pas « abîmé ». Une réserve vague a peu de poids.",
        "**Ne refusez ni n'acceptez à l'aveugle** : si l'objet est visiblement détruit, vous pouvez refuser la livraison ; sinon, acceptez avec réserves écrites.",
      ],
    },
    { type: "h2", text: "Le délai court à connaître" },
    {
      type: "p",
      text: "En droit français du transport de marchandises, la réception sans protestation motivée dans un délai très court après la livraison peut éteindre le droit de réclamer pour avarie ou perte partielle. Ce délai est de **trois jours**, jours fériés non compris, à compter du lendemain de la réception, et la protestation doit être notifiée par un moyen formel (lettre recommandée, par exemple). Ne laissez donc pas passer une semaine en espérant que « ça s'arrangera » : agissez tout de suite, même si vous hésitez encore sur la suite.",
    },
    { type: "h2", text: "Ensuite : prévenir et documenter" },
    {
      type: "ul",
      items: [
        "Écrivez au transporteur, en décrivant précisément le dommage, avec vos photos et la référence de la course.",
        "Signalez-le aussi sur la plateforme par laquelle vous avez réservé, qui peut vous aider à documenter et à faire le lien.",
        "Conservez l'emballage, l'objet endommagé et tous les échanges. Ne jetez rien avant la fin de l'affaire.",
        "Si un devis de réparation ou une facture d'achat existe, gardez-les : ils servent à chiffrer le préjudice.",
      ],
    },
    { type: "h2", text: "Ce qui aide, avant même le transport" },
    {
      type: "p",
      text: "Le meilleur réflexe commence avant le départ : photographier l'objet en bon état, le protéger correctement ([guide d'emballage](/blog/emballer-un-meuble-pour-le-transport)) et demander ce que la garantie du transporteur couvre ([points à vérifier avant d'accepter](/blog/comparer-les-offres-de-transport)). Sur EXPEDITOP, le transporteur photographie l'objet au retrait et à la livraison, et chaque photo porte l'heure et le lieu : cela donne un point de comparaison daté.",
    },
    {
      type: "callout",
      title: "Qui est responsable ?",
      text: "EXPEDITOP met en relation ; le transport est réalisé par le transporteur sous sa propre assurance et sa propre responsabilité. C'est donc à lui que s'adresse la réclamation, la plateforme pouvant vous aider à retrouver les éléments de la course.",
    },
  ],
  faq: [
    {
      question: "Dois-je refuser la livraison si l'objet est abîmé ?",
      answer:
        "Si l'objet est visiblement détruit, vous pouvez refuser. Sinon, il est généralement préférable d'accepter avec des réserves écrites et précises, accompagnées de photos.",
    },
    {
      question: "De combien de temps dispose-t-on pour réclamer ?",
      answer:
        "En droit du transport de marchandises en France, une protestation motivée doit en principe être notifiée dans les trois jours suivant la réception, jours fériés non compris. Agissez sans attendre et vérifiez votre cas sur service-public.fr.",
    },
    {
      question: "Quelles preuves faut-il conserver ?",
      answer:
        "Les photos avant et après, l'emballage, l'objet abîmé, les échanges écrits avec le transporteur, et la facture d'achat ou un devis de réparation.",
    },
  ],
  related: ["comparer-les-offres-de-transport", "emballer-un-meuble-pour-le-transport", "faire-transporter-un-meuble"],
};
