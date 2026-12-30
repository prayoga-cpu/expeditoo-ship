import type { Article } from "../types";

export const article: Article = {
  slug: "petit-demenagement-utilitaire-ou-transporteur",
  title: "Petit déménagement : louer un utilitaire ou passer par un transporteur ?",
  description:
    "Studio, quelques meubles ou un seul gros objet : louer un utilitaire, appeler un déménageur ou un transporteur, selon le volume et la distance.",
  category: "particuliers",
  publishedAt: "2026-12-02",
  updatedAt: "2026-12-30",
  lead:
    "Un petit déménagement tombe entre deux chaises : trop petit pour justifier un déménageur complet, trop encombrant pour se faire en voiture. Plusieurs critères aident à trancher.",
  blocks: [
    { type: "h2", text: "Ce que l'on appelle un petit déménagement" },
    {
      type: "p",
      text: "Un studio, une chambre, quelques meubles et des cartons, ou un seul objet volumineux (canapé, armoire, électroménager). Ce qui compte n'est pas la pièce, mais le volume total, le nombre d'étages et le nombre de personnes disponibles pour porter.",
    },
    { type: "h2", text: "Le comparatif en quatre critères" },
    {
      type: "ul",
      items: [
        "**Le temps que vous y passez.** La location vous demande de récupérer le véhicule, de charger, de conduire et de rendre. Un transporteur le fait à votre place.",
        "**Les bras disponibles.** Si vous êtes seul, un meuble lourd est un problème : il faut quelqu'un qui porte.",
        "**La distance.** Sur un trajet court, la location est souvent rentable ; sur un trajet long, un transporteur qui fait déjà la route peut coûter moins cher que le temps et le carburant d'un aller-retour.",
        "**Les dommages.** Avec un utilitaire loué, un meuble abîmé est votre affaire. Avec un transporteur, il relève de sa garantie : demandez ce qu'elle couvre.",
      ],
    },
    { type: "h2", text: "Les cas où la location est la bonne réponse" },
    {
      type: "p",
      text: "Trajet de quelques kilomètres, plusieurs amis disponibles, un seul aller-retour, un volume que vous maîtrisez. Dans ce cas, vous gardez la maîtrise du calendrier, et il est difficile de faire moins cher.",
    },
    { type: "h2", text: "Les cas où un transporteur est préférable" },
    {
      type: "ul",
      items: [
        "un ou deux gros objets à déplacer, sans besoin de tout un déménagement ;",
        "un trajet de plus de quelques dizaines de kilomètres ;",
        "personne de disponible pour porter ;",
        "des étages sans ascenseur ;",
        "un calendrier serré qui ne laisse pas le temps de louer et de rendre un véhicule.",
      ],
    },
    {
      type: "p",
      text: "Entre les deux, il existe aussi le [camion avec chauffeur](/blog/camion-avec-chauffeur-pour-un-demenagement) : vous portez, un professionnel conduit. Quelle que soit la solution, la [checklist de déménagement](/blog/checklist-demenagement) rappelle les démarches dans l'ordre.",
    },
    {
      type: "p",
      text: "Sur [EXPEDITOP](/), vous décrivez ce qu'il y a à déplacer et plusieurs transporteurs vous envoient leur prix, leurs créneaux et leur véhicule. Vous comparez ([ce qu'il faut vérifier](/blog/comparer-les-offres-de-transport)) et ne payez qu'en acceptant une offre. La demande peut aussi être un déménagement : le formulaire propose une surface ou un volume.",
    },
    {
      type: "callout",
      title: "Pour estimer sans se tromper",
      text: "Notre [calculateur de volume](/calcul-volume-demenagement) additionne vos meubles et vos cartons en m³, et le guide [quel camion pour déménager](/blog/quel-camion-pour-demenager) donne les dimensions des véhicules. Mesurez aussi les passages. Voir [comment mesurer et peser](/blog/mesurer-et-peser-un-objet-a-transporter).",
    },
  ],
  faq: [
    {
      question: "À partir de quel volume faut-il un déménageur ?",
      answer:
        "Il n'y a pas de seuil officiel. Dès que le volume exige plusieurs allers-retours ou beaucoup de bras, un déménageur devient pertinent. En dessous, un utilitaire ou un transporteur suffit souvent.",
    },
    {
      question: "Peut-on demander un déménagement par surface ou par volume ?",
      answer:
        "Oui. Le formulaire de demande propose le type « déménagement » avec une surface ou un volume, plutôt qu'un poids.",
    },
    {
      question: "Est-il possible de ne déplacer qu'un seul meuble ?",
      answer:
        "Oui, c'est même le cas le plus courant : [un canapé](/blog/transporter-un-canape), une armoire ou [un réfrigérateur](/blog/transporter-un-refrigerateur-ou-un-lave-linge). Voir le guide [faire transporter un meuble](/blog/faire-transporter-un-meuble).",
    },
  ],
  related: ["faire-transporter-un-meuble", "mesurer-et-peser-un-objet-a-transporter", "comparer-les-offres-de-transport"],
  ctaTitle: "Petit déménagement",
};
