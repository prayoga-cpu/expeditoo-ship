import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-miroir-ou-un-tableau",
  title: "Transporter un miroir ou un tableau : emballage, position, pièges",
  description:
    "Miroir, grand cadre sous verre, toile peinte : comment les emballer, dans quel sens les placer dans le véhicule et les photos à prendre avant le départ.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Le verre casse par la flexion et par les coins, pas parce qu'il est fragile partout. Une fois ces deux points protégés, un miroir voyage aussi bien qu'une table. Une toile demande d'autres précautions, et surtout pas de plastique collé contre la peinture.",
  blocks: [
    { type: "h2", text: "Toujours debout, jamais à plat" },
    {
      type: "p",
      text: "Un miroir posé à plat plie sous son propre poids à chaque bosse de la route. Debout sur un long côté, il est rigide. C'est la règle la plus utile de ce guide, et elle vaut pour les vitres, les plateaux en verre et les cadres.",
    },
    { type: "h2", text: "Emballer un miroir pas à pas" },
    {
      type: "ol",
      items: [
        "Croisez du ruban de masquage sur le verre, en étoile. Il n'empêche pas la casse, mais il retient les morceaux.",
        "Protégez les quatre coins avec du carton plié ou des coins en mousse.",
        "Enveloppez l'ensemble dans du papier, puis dans du film à bulles, bulles vers l'extérieur.",
        "Placez-le entre deux cartons rigides plus grands que lui, fermés tout autour.",
        "Écrivez « Verre, garder debout » sur les deux faces, avec une flèche vers le haut.",
      ],
    },
    {
      type: "p",
      text: "Pour un grand miroir de salon ou de salle de sport, une caisse en bois est plus sûre. Demandez-la avant : elle se fabrique sur mesure.",
    },
    { type: "h2", text: "Emballer un tableau ou une toile" },
    {
      type: "ul",
      items: [
        "**Toile sans verre** : rien ne doit toucher la peinture. Couvrez-la de papier sans acide, puis d'un carton qui ne s'appuie que sur le châssis.",
        "**Pas de film à bulles contre la peinture** : la chaleur peut y imprimer les bulles.",
        "**Cadre sous verre** : suivez la méthode du miroir.",
        "**Cadre doré ou sculpté** : bourrez les creux de papier froissé, sans serrer.",
        "**Œuvre de valeur** : demandez l'avis d'un professionnel de l'art avant de l'emballer vous-même.",
      ],
    },
    {
      type: "p",
      text: "Pour une œuvre achetée en salle des ventes, lisez aussi notre guide pour [transporter un lot acheté aux enchères](/blog/transporter-un-lot-achete-aux-encheres) : le retrait a ses propres délais et ses propres papiers.",
    },
    { type: "h2", text: "Dans le véhicule" },
    {
      type: "p",
      text: "Le miroir se place sur la tranche, dans le sens de la route, contre une paroi plate ou entre deux matelas. Il est sanglé en haut et en bas, avec une couverture entre la sangle et le cadre. Rien ne s'appuie contre lui, et rien ne se trouve au-dessus. En hiver, laissez-le revenir à la température de la pièce avant de le déballer, pour éviter la buée sous le verre.",
    },
    { type: "h2", text: "Avant de le confier" },
    {
      type: "p",
      text: "Prenez une photo de face, une de chaque coin et une du dos. Notez les défauts qui existent déjà. Si un dommage apparaît à l'arrivée, ces photos comptent : voyez [les bons réflexes en cas d'objet abîmé](/blog/objet-abime-a-la-livraison-les-bons-reflexes).",
    },
    {
      type: "callout",
      title: "Sur EXPEDITOP",
      text: "Précisez les dimensions avec le cadre, le poids estimé et si l'objet sera déjà emballé au retrait. Ajoutez la valeur si elle est importante, et demandez au transporteur ce que couvre son assurance. [Publier une demande](/create).",
    },
  ],
  faq: [
    {
      question: "Peut-on transporter un miroir à plat dans une voiture ?",
      answer:
        "C'est la position la plus risquée. S'il ne tient pas debout sur la tranche, choisissez un véhicule plus grand.",
    },
    {
      question: "Qui doit emballer le miroir ou le tableau ?",
      answer:
        "Le plus souvent, c'est vous. Si vous préférez que le transporteur le fasse, écrivez-le dans la demande pour que son offre en tienne compte.",
    },
    {
      question: "Faut-il déclarer la valeur d'une œuvre ?",
      answer:
        "Oui, dites-le avant d'accepter une offre. Les assurances de transport ont des plafonds, et certaines œuvres demandent une couverture à part.",
    },
  ],
  related: ["transporter-un-aquarium", "emballer-un-meuble-pour-le-transport", "transporter-un-lot-achete-aux-encheres", "objet-abime-a-la-livraison-les-bons-reflexes"],
  ctaTitle: "Miroir ou tableau à transporter",
};
