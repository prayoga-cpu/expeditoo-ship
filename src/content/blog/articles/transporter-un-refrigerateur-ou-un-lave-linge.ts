import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-refrigerateur-ou-un-lave-linge",
  title: "Transporter un réfrigérateur ou un lave-linge sans l'abîmer",
  description:
    "Debout ou couché, combien de temps attendre avant de rebrancher, brides du tambour, vidange : préparer un frigo ou une machine à laver pour le transport.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Un réfrigérateur se transporte debout et vide, et il attend quelques heures avant d'être rebranché. Un lave-linge voyage vidangé, avec le tambour bloqué. Ces précautions prennent peu de temps, et les oublier peut abîmer un appareil qui fonctionnait très bien la veille.",
  blocks: [
    { type: "h2", text: "Réfrigérateur : debout, toujours si possible" },
    {
      type: "p",
      text: "Le compresseur contient de l'huile. Quand l'appareil est couché, cette huile peut quitter sa place et gagner le circuit de froid. Les vibrations de la route sont aussi mieux absorbées quand l'appareil est droit : [Liebherr recommande de transporter ses appareils à la verticale](https://www.liebherr.com/fr-fr/refrigerateurs-congelateurs/comment-demenager-refrigerateur-congelateur-8294694), éventuellement légèrement inclinés. Choisissez donc un véhicule assez haut avant de penser à le coucher.",
    },
    { type: "h2", text: "Préparer le réfrigérateur, étape par étape" },
    {
      type: "ol",
      items: [
        "Videz-le, puis débranchez-le la veille pour laisser le givre fondre. Gardez une serpillière à portée de main.",
        "Videz le bac de récupération d'eau et séchez l'intérieur.",
        "Retirez les clayettes, les bacs et les balconnets, et emballez le verre à part.",
        "Fermez les portes avec une sangle ou un ruban qui ne laisse pas de colle.",
        "Protégez les angles et la grille arrière, qui se déforme facilement.",
        "Déplacez-le avec un diable, sanglé, sans l'incliner plus que nécessaire.",
      ],
    },
    { type: "h2", text: "Combien de temps attendre avant de le rebrancher ?" },
    {
      type: "p",
      text: "Les fabricants ne donnent pas tous le même chiffre, et la notice de votre appareil passe avant tout le reste. Deux repères publiés :",
    },
    {
      type: "ul",
      items: [
        "**Transporté debout :** [Haier](https://www.haier-europe.com/fr_FR/blogs/news/combien-de-temps-avant-de-brancher-un-refrigerateur) indique qu'une attente de deux heures suffit généralement.",
        "**Transporté couché ou incliné :** Haier conseille de patienter entre douze et vingt-quatre heures. Liebherr demande quarante-huit heures pour ses appareils transportés à l'horizontale.",
        "**Vous ne savez pas comment il a voyagé :** attendez au moins une journée entière, et cherchez la consigne de votre modèle.",
      ],
    },
    {
      type: "p",
      text: "Une fois rebranché, laissez-le atteindre sa température avant d'y remettre les courses. Demandez au transporteur dans quelle position l'appareil a voyagé : c'est la réponse qui décide de l'attente.",
    },
    { type: "h2", text: "Lave-linge : vidanger et bloquer le tambour" },
    {
      type: "p",
      text: "Le tambour est suspendu à des ressorts. Sans blocage, il cogne contre la carrosserie à chaque secousse. Les machines sont livrées avec des **brides de transport**, de longues vis qui se placent à l'arrière : remettez-les si vous les avez gardées. À défaut, demandez au fabricant s'il en fournit pour votre modèle.",
    },
    {
      type: "ol",
      items: [
        "Fermez l'arrivée d'eau, débranchez la machine, puis dévissez les tuyaux au-dessus d'une bassine.",
        "Videz l'eau restante par le filtre, en bas de l'appareil.",
        "Posez les brides de transport à l'arrière.",
        "Fixez les tuyaux et le câble le long de la machine, et fermez le hublot.",
        "Transportez-la debout, calée et sanglée.",
      ],
    },
    {
      type: "p",
      text: "À l'arrivée, **retirez les brides avant le premier lavage** : une machine lancée tambour bloqué peut être gravement endommagée. Mettez-la de niveau et faites un premier cycle à vide en surveillant les raccords.",
    },
    { type: "h2", text: "Un poids à ne pas sous-estimer" },
    {
      type: "p",
      text: "Un lave-linge est petit mais très lourd, car il contient un lest. Un réfrigérateur américain demande presque toujours plus de deux personnes, et ses portes doivent parfois être retirées pour passer. Relevez le poids sur la fiche du fabricant, mesurez les portes, et signalez les étages : [mesurer et peser un objet à transporter](/blog/mesurer-et-peser-un-objet-a-transporter) explique comment.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "La marque et le modèle, la hauteur, le poids, l'étage, et la consigne « à transporter debout ». Précisez aussi si l'appareil sera déjà débranché et vidangé à l'arrivée du transporteur, et qui s'occupe du raccordement. [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on coucher un réfrigérateur dans une voiture ?",
      answer:
        "C'est à éviter. Si vous n'avez pas d'autre solution, cherchez d'abord dans la notice si le fabricant l'accepte et sur quel côté, puis respectez l'attente qu'il indique avant de le rebrancher.",
    },
    {
      question: "Que faire si j'ai perdu les brides de mon lave-linge ?",
      answer:
        "Demandez au fabricant ou à un vendeur de pièces détachées s'il en existe pour votre modèle. Sans brides, le transport reste plus risqué : gardez la machine debout, limitez les secousses et prévenez le transporteur.",
    },
    {
      question: "Le transporteur rebranche-t-il l'appareil ?",
      answer:
        "Pas par défaut. Le raccordement ne fait pas partie du transport : posez la question dans la messagerie avant d'accepter une offre si vous en avez besoin.",
    },
  ],
  related: [
    "transporter-une-cave-a-vin",
    "mesurer-et-peser-un-objet-a-transporter",
    "prix-du-transport-d-un-meuble",
    "petit-demenagement-utilitaire-ou-transporteur",
  ],
  ctaTitle: "Électroménager à transporter",
};
