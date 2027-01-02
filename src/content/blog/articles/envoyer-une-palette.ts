import type { Article } from "../types";

export const article: Article = {
  slug: "envoyer-une-palette",
  title: "Envoyer une palette quand on est un particulier : le guide",
  description:
    "Dimensions d'une palette Europe, poids, filmage, hayon et adresse sans quai : préparer et envoyer une palette en France quand on est un particulier.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2027-01-02",
  lead:
    "Une palette sert à déplacer en une fois ce qui demanderait dix colis : du carrelage, des pièces, un moteur, des cartons. Un particulier peut en envoyer une. La difficulté n'est pas la route, mais le chargement et le déchargement.",
  blocks: [
    { type: "h2", text: "Les dimensions d'une palette Europe" },
    {
      type: "p",
      text: "La plus courante est la palette Europe. Voici [les données publiées par EPAL](https://www.epal-pallets.org/fileadmin/user_upload/ntg_package/images/Produktdownloads/Produktdatenbla__tter/F/EPAL-DS_Europalette_QR-Code_FR.pdf), l'association qui la contrôle :",
    },
    {
      type: "ul",
      items: [
        "**Surface :** 80 × 120 cm.",
        "**Hauteur à vide :** 14,4 cm.",
        "**Poids à vide :** environ 25 kg.",
        "**Charge maximale :** 1 500 kg.",
      ],
    },
    {
      type: "p",
      text: "Au sol, elle occupe 0,96 m², soit 0,4 mètre plancher : le [calculateur de mètre plancher](/calcul-metre-plancher) fait le compte pour plusieurs palettes. La hauteur que vous annoncez doit compter la palette elle-même : un chargement de 1 m donne environ 1,15 m au total. Il existe aussi des palettes de 100 × 120 cm : mesurez la vôtre au lieu de supposer.",
    },
    { type: "h2", text: "Préparer une palette qui tient la route" },
    {
      type: "ol",
      items: [
        "Choisissez une palette sèche, sans planche cassée ni clou qui dépasse.",
        "Placez les objets les plus lourds en bas et au centre.",
        "Restez à l'intérieur des bords : ce qui dépasse sera heurté.",
        "Croisez les cartons d'un rang à l'autre, comme des briques.",
        "Remplissez les vides, puis posez un carton rigide sur le dessus.",
        "Filmez en commençant par le bas, en prenant aussi les blocs de la palette, pour que la charge ne glisse pas.",
        "Ajoutez deux sangles si l'ensemble est lourd ou haut.",
        "Collez l'adresse sur deux côtés, et prenez une photo de chaque face.",
      ],
    },
    { type: "h2", text: "La question qui décide de tout : comment la décharger ?" },
    {
      type: "p",
      text: "Une entreprise a souvent un quai ou un chariot élévateur. Une maison, non. Il faut alors un camion avec **hayon** et un transpalette. Vérifiez ces points aux deux adresses :",
    },
    {
      type: "ul",
      items: [
        "un camion peut-il s'arrêter devant, et dans quel sens arrive-t-il ;",
        "y a-t-il du gravier, une pente ou une marche, qui bloquent un transpalette ;",
        "qui réceptionne la palette, et où sera-t-elle posée ;",
        "le poids total reste-t-il sous la limite du hayon.",
      ],
    },
    {
      type: "p",
      text: "Sans ces moyens, demandez un déchargement carton par carton. C'est plus long : dites-le dès la demande.",
    },
    { type: "h2", text: "Palette, colis ou transport d'un objet ?" },
    {
      type: "p",
      text: "Sous 30 kg et avec des dimensions modestes, un colis suffit. Pour un meuble fragile, la palette n'est pas toujours la meilleure idée : un transporteur qui le charge directement avec des couvertures évite deux manutentions. La palette est utile pour ce qui est lourd, compact et résistant.",
    },
    {
      type: "p",
      text: "Pour l'étranger, le bois compte aussi. EPAL précise que ses palettes reçoivent le traitement thermique de la norme NIMP 15, demandée par de nombreux pays pour le bois d'emballage. Voir [envoyer un objet à l'étranger](/blog/envoyer-un-objet-a-l-etranger).",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Longueur, largeur, hauteur totale, poids total, contenu, « gerbable » ou non, et la présence ou non d'un moyen de déchargement à chaque adresse. [Publier une demande](/create) est gratuit, et vous [comparez les offres](/blog/comparer-les-offres-de-transport) avant de choisir.",
    },
  ],
  faq: [
    {
      question: "Où trouver une palette ?",
      answer:
        "Demandez à un magasin de bricolage, un grossiste ou un voisin commerçant. Vérifiez son état, et demandez avant de prendre : beaucoup de palettes sont consignées.",
    },
    {
      question: "Que veut dire « gerbable » ?",
      answer:
        "Qu'une autre palette peut être posée dessus. Si votre chargement est fragile ou irrégulier, écrivez « non gerbable » dans la demande et sur la palette.",
    },
    {
      question: "Comment peser une palette sans balance ?",
      answer:
        "Additionnez les poids inscrits sur les emballages, puis ajoutez environ 25 kg pour la palette. Annoncez que c'est une estimation.",
    },
  ],
  related: [
    "mesurer-et-peser-un-objet-a-transporter",
    "envoyer-un-objet-a-l-etranger",
    "comparer-les-offres-de-transport",
  ],
  ctaTitle: "Palette à transporter",
};
