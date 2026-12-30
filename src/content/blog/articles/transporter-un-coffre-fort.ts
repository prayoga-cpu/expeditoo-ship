import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-coffre-fort",
  title: "Transporter un coffre-fort : poids, accès et précautions",
  description:
    "Poids réel, scellement, escalier, plancher : ce qu'il faut vérifier avant de déplacer un coffre-fort, et ce qu'il faut dire au transporteur.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Un coffre-fort concentre beaucoup de poids sur une petite surface. C'est ce qui le rend difficile à voler, et difficile à déplacer. Avant de chercher des bras, il faut connaître trois choses : son poids réel, la façon dont il est fixé, et le chemin jusqu'à la rue.",
  blocks: [
    { type: "h2", text: "Trouver le poids réel" },
    {
      type: "p",
      text: "Ne vous fiez pas à la taille. Les parois peuvent être remplies de béton ou doublées de blindage, et deux coffres de même volume peuvent avoir des poids très différents. Le chiffre se trouve sur la **plaque signalétique**, [souvent à l'intérieur de la porte](https://conseils.hellopro.fr/comment-demenager-un-coffre-fort-professionnel-6233.html), ou dans la notice.",
    },
    {
      type: "p",
      text: "Si la plaque a disparu, relevez la marque, le modèle et les dimensions, puis demandez le poids au fabricant. À défaut, dites clairement au transporteur que le poids est inconnu : c'est une information importante, pas un détail à cacher.",
    },
    { type: "h2", text: "À partir de quel poids faut-il un spécialiste ?" },
    {
      type: "ul",
      items: [
        "**Un petit coffre à poser :** deux personnes et un diable suffisent souvent, de plain-pied.",
        "**Jusqu'à 200 kg, sans marche :** il se déplace avec du matériel adapté, comme un transpalette ou un diable renforcé.",
        "**Au-delà de 300 kg :** le même guide professionnel recommande une entreprise de manutention lourde. Ce n'est plus une question de force, mais d'équipement.",
      ],
    },
    {
      type: "p",
      text: "Entre les deux, tout dépend de l'accès. Trois marches comptent plus que cent mètres de couloir.",
    },
    { type: "h2", text: "Vérifier le sol et l'escalier" },
    {
      type: "p",
      text: "Le poids d'un coffre repose sur quatre petits points. Un carrelage peut se fendre et un parquet peut se marquer, même sans choc. On pose des plaques rigides pour répartir la charge sur tout le trajet.",
    },
    {
      type: "p",
      text: "Pour l'escalier, la matière change tout. Le guide cité plus haut déconseille de dépasser 200 kg sur un escalier en bois. Regardez aussi la charge maximale affichée dans l'ascenseur, et n'oubliez pas d'ajouter les personnes et le chariot.",
    },
    { type: "h2", text: "Préparer le coffre" },
    {
      type: "ol",
      items: [
        "**Videz-le entièrement.** Papiers, bijoux, argent et armes voyagent avec vous, jamais dans le coffre.",
        "Vérifiez s'il est scellé : ouvrez la porte et cherchez des boulons au fond ou à l'arrière.",
        "S'il est fixé, prévoyez de le desceller avant le jour du transport, et de reboucher le sol ou le mur.",
        "Notez le code et gardez les clés sur vous. Pour une serrure électronique, changez les piles avant le départ.",
        "Fermez la porte et bloquez-la avec une sangle : une porte de coffre qui s'ouvre déséquilibre tout l'ensemble.",
        "Protégez les angles avec une couverture, pour les murs autant que pour le coffre.",
      ],
    },
    { type: "h2", text: "Pendant le trajet" },
    {
      type: "p",
      text: "Le coffre voyage debout ou sur le dos selon sa forme, contre la cloison avant du véhicule, sanglé en deux points. Il ne doit pas pouvoir glisser au freinage. Demandez aussi la charge utile du véhicule : un camion volumineux n'accepte pas toujours un objet très lourd.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Le poids lu sur la plaque, les trois dimensions, « vide » ou « à desceller », le nombre de marches à chaque adresse, la largeur du passage le plus étroit et le type d'escalier. Ajoutez une photo du coffre et une photo du chemin. Voir [mesurer et peser un objet](/blog/mesurer-et-peser-un-objet-a-transporter). [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Peut-on transporter un coffre-fort couché ?",
      answer:
        "Souvent oui, sur le dos, si la notice ne l'interdit pas. Évitez de le poser sur la porte : les charnières et le mécanisme supporteraient tout le poids.",
    },
    {
      question: "Faut-il ouvrir le coffre devant le transporteur ?",
      answer:
        "Montrez-lui qu'il est vide avant le chargement. C'est plus simple pour tout le monde, et cela évite toute discussion à l'arrivée.",
    },
    {
      question: "Le transporteur peut-il refixer le coffre ?",
      answer:
        "Ce n'est pas compris dans un transport. Demandez-le dans la messagerie, ou prévoyez un artisan : la fixation dépend du mur et du sol.",
    },
  ],
  related: [
    "mesurer-et-peser-un-objet-a-transporter",
    "comparer-les-offres-de-transport",
    "faire-transporter-un-piano",
  ],
  ctaTitle: "Coffre-fort à transporter",
};
