import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-billard",
  title: "Déménager un billard : démontage, ardoise et remise à niveau",
  description:
    "Poids d'une table en ardoise, démontage du tapis, transport des plaques et remise à niveau : comment préparer le déménagement d'un billard.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Un billard en ardoise ne se porte pas d'un seul bloc. On retire les bandes et le tapis, on sort la ou les plaques d'ardoise, puis on remonte et on remet le tout de niveau. Le transport lui-même est la partie la plus simple.",
  blocks: [
    { type: "h2", text: "Combien pèse un billard ?" },
    {
      type: "p",
      text: "Tout dépend du plateau. Decathlon distingue [deux familles](https://conseilsport.decathlon.fr/comment-regler-sa-table-de-billard) :",
    },
    {
      type: "ul",
      items: [
        "**Plateau en bois ou composite :** plus léger, parfois pliable. À deux ou trois, il se déplace comme un gros meuble.",
        "**Plateau en ardoise :** une table de 7 à 10 pieds pèse entre 400 et 800 kg, voire plus.",
        "**Snooker de 12 pieds :** le poids dépasse souvent une tonne. C'est un travail de spécialiste.",
      ],
    },
    {
      type: "p",
      text: "Pour savoir ce que vous avez, regardez sous la table. L'ardoise est une pierre grise et froide, en une plaque ou en trois. Une fiche produit ou une facture donne le poids exact.",
    },
    { type: "h2", text: "Démonter dans le bon ordre" },
    {
      type: "ol",
      items: [
        "Rangez les billes, les queues et le triangle dans un carton à part.",
        "Photographiez chaque assemblage avant de dévisser : ces images serviront au remontage.",
        "Retirez les poches si la table en a, puis les bandes, vissées par dessous.",
        "Décollez ou dégrafez le tapis doucement. Un tapis agrafé peut parfois resservir ; un tapis collé est souvent à remplacer.",
        "Dévissez l'ardoise. S'il y a plusieurs plaques, numérotez-les et notez leur sens.",
        "Sortez les plaques une par une, à plusieurs, puis démontez le châssis et les pieds.",
      ],
    },
    {
      type: "p",
      text: "Mettez les vis de chaque étape dans un sachet étiqueté. C'est le geste qui fait gagner le plus de temps à l'arrivée.",
    },
    { type: "h2", text: "Transporter l'ardoise" },
    {
      type: "p",
      text: "L'ardoise est lourde et cassante. Elle supporte mal la flexion : une plaque portée à plat par ses deux extrémités peut se fendre. On la porte **sur la tranche**, comme une vitre, puis on la cale debout contre la paroi du véhicule ou à plat sur un support qui la soutient partout. Protégez surtout les angles et les bords des trous.",
    },
    {
      type: "p",
      text: "Une plaque fendue ne se répare pas facilement. Prévoyez assez de personnes, et refusez l'idée de « juste la glisser un peu ».",
    },
    { type: "h2", text: "Remonter et mettre de niveau" },
    {
      type: "p",
      text: "Choisissez l'emplacement définitif avant de remonter. Une table déplacée doit être réglée de nouveau. Decathlon conseille un niveau à bulle le plus long possible : on règle d'abord un grand côté, qui sert de référence, puis les deux largeurs. Pour une table en ardoise en trois parties, les joints entre les plaques doivent aussi être alignés, et beaucoup de propriétaires confient cette étape à un billardier.",
    },
    {
      type: "p",
      text: "Vérifiez enfin la place autour de la table. Il faut pouvoir reculer avec une queue sur les quatre côtés.",
    },
    {
      type: "callout",
      title: "Transport seul ou service complet ?",
      text: "Un transporteur déplace une table déjà démontée. Un billardier démonte, remonte et pose un tapis neuf. Vous pouvez combiner les deux : dites dans votre demande ce qui sera déjà fait à l'arrivée du transporteur. [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on déménager un billard sans le démonter ?",
      answer:
        "Pour un modèle léger au plateau en bois, oui, si les portes sont assez larges. Pour une table en ardoise, c'est déconseillé : le poids et la torsion risquent d'abîmer le châssis et la pierre.",
    },
    {
      question: "Comment déménager un billard français ?",
      answer:
        "La méthode est la même, sans poches à retirer. Beaucoup de billards français ont une ardoise épaisse et parfois un chauffage : débranchez-le et signalez-le.",
    },
    {
      question: "Combien de personnes faut-il ?",
      answer:
        "Cela dépend du poids de la plaque la plus lourde. Donnez ce chiffre et le nombre de marches au transporteur : il vous dira combien de porteurs il prévoit.",
    },
  ],
  related: [
    "mesurer-et-peser-un-objet-a-transporter",
    "faire-transporter-un-piano",
    "transporter-un-coffre-fort",
  ],
  ctaTitle: "Billard à transporter",
};
