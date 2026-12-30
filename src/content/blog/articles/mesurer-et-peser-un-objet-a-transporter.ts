import type { Article } from "../types";

export const article: Article = {
  slug: "mesurer-et-peser-un-objet-a-transporter",
  title: "Mesurer et peser un objet à transporter pour obtenir des offres justes",
  description:
    "Relever les dimensions, estimer le poids, décrire étages, escaliers et portes : la méthode pour recevoir un prix et un véhicule adaptés à votre objet.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-30",
  lead:
    "Un transporteur ne voit pas votre objet : il juge sur votre description. Des dimensions approximatives donnent des offres approximatives, et une surprise le jour du retrait coûte du temps à tout le monde. Dix minutes de relevé suffisent à l'éviter.",
  blocks: [
    { type: "h2", text: "Les trois mesures à relever" },
    {
      type: "p",
      text: "Prenez un mètre ruban et notez la **longueur, la largeur et la hauteur** de l'objet, au point le plus grand de chaque côté. Pour un canapé, c'est le plus souvent le dossier pour la hauteur et les accoudoirs pour la largeur. Pour un meuble à pieds, mesurez pieds compris.",
    },
    {
      type: "ul",
      items: [
        "Arrondissez toujours **vers le haut** : un objet décrit trop petit est la première cause de véhicule inadapté.",
        "Pour un objet démontable, donnez les dimensions assemblé et, si possible, démonté.",
        "Pour un objet de forme irrégulière, donnez le plus petit rectangle dans lequel il tient.",
      ],
    },
    { type: "h2", text: "Estimer le poids sans balance" },
    {
      type: "p",
      text: "Vous n'avez pas besoin du poids exact, mais d'une fourchette honnête. Une balance pèse-personne suffit pour les petits objets : pesez-vous avec, puis sans. Pour un meuble, la fiche du fabricant ou l'annonce d'achat indique souvent le poids. À défaut, comparez : un meuble en bois massif pèse nettement plus qu'un meuble en panneaux de particules de même taille.",
    },
    {
      type: "p",
      text: "Là encore, arrondissez vers le haut. Sous-estimer le poids est dangereux pour ceux qui portent, et peut faire proposer un véhicule qui n'est pas prévu pour la charge.",
    },
    { type: "h2", text: "Décrire les passages, pas seulement l'objet" },
    {
      type: "p",
      text: "Un meuble qui tient dans une camionnette peut ne pas passer dans votre cage d'escalier. Avant de publier, mesurez aussi :",
    },
    {
      type: "ul",
      items: [
        "la largeur des portes et des couloirs que l'objet devra traverser ;",
        "la largeur et les virages de l'escalier, ou la dimension intérieure de l'ascenseur ;",
        "le nombre d'étages, avec ou sans ascenseur, au départ et à l'arrivée ;",
        "la distance entre l'endroit où le véhicule peut se garer et la porte.",
      ],
    },
    { type: "h2", text: "Ce que cela change dans les offres" },
    {
      type: "p",
      text: "Le poids et le volume déterminent le véhicule ; les étages et les passages déterminent le nombre de personnes et la durée du travail. Pour plusieurs meubles, [calculez le volume total en m³](/calcul-volume-demenagement). Une description complète permet au transporteur de répondre avec un prix qu'il tiendra, au lieu d'ajouter des frais au retrait. C'est aussi plus agréable pour vous : vous comparez des offres qui parlent de la même chose.",
    },
    {
      type: "callout",
      title: "Sur EXPEDITOP",
      text: "Le formulaire de demande propose des tranches de poids et des formats standard (de S à XXL, « un vélo », « une montre ») si vous préférez ne pas mesurer, et accepte des dimensions exactes quand vous les avez. Plus la description est précise, plus les offres le sont. [Publier une demande](/create).",
    },
    { type: "h2", text: "Une dernière vérification" },
    {
      type: "p",
      text: "Posez-vous la question à l'envers : « si je devais porter cet objet seul jusqu'à sa nouvelle place, par où passerais-je ? ». Le point où vous hésitez est celui à signaler. Joignez des photos de l'objet et des passages difficiles à votre demande.",
    },
  ],
  faq: [
    {
      question: "Quelle précision faut-il pour les dimensions ?",
      answer:
        "À quelques centimètres près, en arrondissant vers le haut. Ce qui compte, c'est que le véhicule et le nombre de personnes proposés conviennent.",
    },
    {
      question: "Que faire si je ne connais pas le poids de mon objet ?",
      answer:
        "Donnez une fourchette prudente, par comparaison avec un objet dont vous connaissez le poids, et précisez qu'elle est estimée. Mieux vaut une estimation honnête qu'un chiffre trop bas.",
    },
    {
      question: "Les étages comptent-ils vraiment dans le prix ?",
      answer:
        "Oui, car ils changent le temps de travail et le nombre de personnes. Indiquer clairement les étages et la présence d'un ascenseur évite que le tarif change au moment du retrait.",
    },
  ],
  related: ["faire-transporter-un-meuble", "comparer-les-offres-de-transport", "emballer-un-meuble-pour-le-transport"],
  ctaTitle: "Objet à transporter",
};
