import type { Article } from "../types";

export const article: Article = {
  slug: "transporter-un-matelas",
  title: "Transporter un matelas : à plat, plié ou roulé, sans l'abîmer",
  description:
    "Matelas à ressorts, en mousse ou en latex : dans quel sens le porter, s'il peut être plié, comment le protéger et quand ne pas le mettre sur un toit.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Un matelas est léger pour sa taille, mais mou, large et salissant. Les dégâts viennent rarement du poids : ils viennent d'un pli trop serré, d'une housse absente ou d'une galerie de toit. Voici comment le déplacer proprement.",
  blocks: [
    { type: "h2", text: "Quel matelas peut être plié ou roulé ?" },
    {
      type: "p",
      text: "Tout dépend de ce qu'il y a dedans. L'étiquette cousue sur le côté l'indique, et la notice du fabricant passe avant tout conseil général.",
    },
    {
      type: "ul",
      items: [
        "**Ressorts** : ne le pliez pas. Les ressorts et le cadre peuvent se déformer, et la bosse reste.",
        "**Mousse** : la plupart supportent une courbure douce pendant un trajet court. Un matelas livré roulé dans un carton ne se remet pas aussi serré à la main.",
        "**Latex** : souple mais lourd. Il se courbe, mais il se déchire si on le tire par un coin.",
        "**Matelas avec sur-matelas cousu** : traitez-le comme la partie la plus fragile des deux.",
      ],
    },
    { type: "h2", text: "À plat ou debout dans le véhicule ?" },
    {
      type: "p",
      text: "À plat, le matelas ne travaille pas : c'est la meilleure position si rien ne pèse dessus. Debout sur la tranche, il prend moins de place et protège même les meubles voisins, à condition d'être tenu sur toute sa longueur. Appuyé de travers et sans sangle, il s'affaisse en virage.",
    },
    {
      type: "p",
      text: "Un matelas de 140 × 190 cm et de 20 cm d'épaisseur occupe environ 0,5 m³. Pour ajouter le sommier et le reste de la chambre, utilisez notre [calcul du volume en m³](/calcul-volume-demenagement).",
    },
    { type: "h2", text: "Le protéger de la saleté et de l'humidité" },
    {
      type: "ol",
      items: [
        "Retirez les draps et aérez le matelas quelques heures.",
        "Glissez-le dans une housse de déménagement, ou dans un film épais fermé au ruban adhésif. Ne collez jamais le ruban sur le tissu.",
        "Faites passer le matelas par la tranche dans les portes et l'escalier, à deux personnes.",
        "Posez-le sur un sol propre et sec, jamais directement sur le plancher d'un fourgon qui a transporté des gravats.",
        "À l'arrivée, ouvrez la housse sans attendre : l'humidité enfermée laisse des taches.",
      ],
    },
    { type: "h2", text: "Sur le toit d'une voiture : pourquoi l'éviter" },
    {
      type: "p",
      text: "Un matelas à plat sur une galerie prend le vent comme une voile. Tenir le bord avec la main par la fenêtre ne sert à rien : la force du vent est bien plus grande. S'il n'y a vraiment pas d'autre solution, il faut des barres de toit, des sangles qui font le tour complet, et une allure réduite sur un trajet très court. Le conducteur est responsable de son chargement.",
    },
    {
      type: "p",
      text: "Un trajet dans un véhicule fermé reste plus simple. Un transporteur qui passe déjà par votre route peut souvent ajouter un matelas à son chargement.",
    },
    {
      type: "callout",
      title: "Sur EXPEDITOP",
      text: "Indiquez la taille, le type de matelas et l'étage, et ajoutez une photo. Le sommier et le cadre de lit peuvent partir dans la même demande. [Publier une demande](/create).",
    },
  ],
  faq: [
    {
      question: "Peut-on plier un matelas à ressorts pour passer un escalier ?",
      answer:
        "Mieux vaut l'éviter. Faites-le passer debout, sur la tranche, en le penchant légèrement. Si l'escalier est trop étroit, mesurez la fenêtre avant d'envisager de forcer.",
    },
    {
      question: "Combien de temps un matelas en mousse peut-il rester roulé ?",
      answer:
        "Le temps du trajet, pas plus. Déroulez-le dès l'arrivée et laissez-le reprendre sa forme avant de dormir dessus.",
    },
    {
      question: "Que faire de l'ancien matelas ?",
      answer:
        "Beaucoup de déchetteries l'acceptent, et un vendeur peut proposer la reprise. Renseignez-vous auprès de votre mairie avant le jour du transport.",
    },
  ],
  related: ["emballer-un-meuble-pour-le-transport", "transporter-un-canape", "petit-demenagement-utilitaire-ou-transporteur"],
  ctaTitle: "Matelas à transporter",
};
