import type { Article } from "../types";

export const article: Article = {
  slug: "envoyer-ou-transporter-un-velo",
  title: "Envoyer un vélo : par colis ou avec un transporteur ?",
  description:
    "Dimensions maximales à La Poste, démontage, emballage et cas du vélo électrique : comment envoyer un vélo en France, en colis ou monté.",
  category: "particuliers",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  lead:
    "Un vélo peut partir en colis s'il est démonté et s'il entre dans un carton assez petit. Sinon, il voyage monté dans le véhicule d'un transporteur. Le bon choix dépend de la taille du cadre, de votre patience avec les outils et de la valeur du vélo.",
  blocks: [
    { type: "h2", text: "Les limites d'un envoi par La Poste" },
    {
      type: "p",
      text: "[La Poste accepte les vélos](https://www.laposte.fr/envoyer/envoyer-velo) en colis volumineux. Trois chiffres à vérifier avant d'acheter un carton :",
    },
    {
      type: "ul",
      items: [
        "**Dimensions :** longueur + largeur + hauteur de 200 cm au maximum.",
        "**Poids :** jusqu'à 30 kg pour la France, 20 ou 30 kg selon le pays à l'étranger.",
        "**Supplément :** il s'applique quand la somme dépasse 150 cm, ou quand la longueur dépasse 100 cm.",
      ],
    },
    {
      type: "p",
      text: "Un carton de magasin de vélo dépasse souvent ces 200 cm : mesurez avant de le rapporter. La Poste suggère d'envoyer les roues dans un second colis si tout n'entre pas dans le premier.",
    },
    { type: "h2", text: "Démonter et emballer un vélo" },
    {
      type: "ol",
      items: [
        "Prenez des photos, et notez le numéro gravé sur le cadre.",
        "Retirez les pédales. Attention, la pédale gauche se dévisse dans l'autre sens.",
        "Enlevez les roues, la selle, le guidon et le panier.",
        "Placez une cale entre les pattes de la fourche et du cadre, pour qu'elles ne se tordent pas.",
        "Protégez le dérailleur : c'est la pièce qui casse le plus facilement.",
        "Entourez le cadre de mousse ou de carton, puis attachez les pièces entre elles.",
        "Fermez avec du ruban adhésif. La Poste refuse les sangles et la corde.",
      ],
    },
    { type: "h2", text: "Quand le laisser monté" },
    {
      type: "p",
      text: "Un transporteur qui fait déjà la route peut prendre le vélo entier, debout et sanglé. C'est utile dans plusieurs cas :",
    },
    {
      type: "ul",
      items: [
        "un vélo cargo, un tandem ou un grand cadre, qui n'entre pas dans un colis ;",
        "un vélo ancien ou de valeur que vous préférez ne pas démonter ;",
        "plusieurs vélos à la fois ;",
        "un achat d'occasion que le vendeur ne veut pas emballer.",
      ],
    },
    {
      type: "p",
      text: "Pour ce dernier cas, le guide [faire livrer un achat d'occasion](/blog/faire-livrer-un-meuble-achete-d-occasion) explique comment organiser la remise avec le vendeur.",
    },
    { type: "h2", text: "Le cas du vélo électrique" },
    {
      type: "p",
      text: "La batterie au lithium change tout. Elle est soumise aux règles des marchandises dangereuses, et les services de colis limitent ou refusent les plus puissantes. **Demandez l'accord écrit du service choisi avant d'envoyer**, batterie comprise ou non. Le vélo lui-même est lourd : pesez-le sans la batterie.",
    },
    {
      type: "p",
      text: "Avec un transporteur, signalez le type de vélo dès la demande. Retirez la batterie, protégez ses contacts, et ne confiez jamais une batterie gonflée, fendue ou tombée.",
    },
    {
      type: "callout",
      title: "Ce qu'il faut écrire dans votre demande",
      text: "Le type de vélo, sa longueur, son poids, monté ou démonté, électrique ou non, et sa valeur approximative. Ajoutez une photo de chaque côté. Au moment de la remise, relisez aussi [les bons réflexes en cas de dommage](/blog/objet-abime-a-la-livraison-les-bons-reflexes). [Publier une demande](/create) est gratuit.",
    },
  ],
  faq: [
    {
      question: "Quel carton choisir pour envoyer un vélo ?",
      answer:
        "Un carton épais dont la somme des trois côtés reste sous 200 cm pour La Poste. Un magasin de cycles peut parfois donner un carton : mesurez-le, car beaucoup sont trop grands.",
    },
    {
      question: "Peut-on envoyer un vélo d'enfant ?",
      answer:
        "Oui, et c'est le plus simple. Il suffit souvent de retirer les pédales, le guidon et la roue avant pour rester dans les dimensions.",
    },
    {
      question: "Faut-il dégonfler les pneus ?",
      answer:
        "Baissez un peu la pression, surtout pour un envoi par avion, mais laissez assez d'air pour protéger les jantes.",
    },
  ],
  related: [
    "faire-livrer-un-meuble-achete-d-occasion",
    "faire-transporter-une-moto-ou-un-scooter",
    "mesurer-et-peser-un-objet-a-transporter",
  ],
  ctaTitle: "Vélo à transporter",
};
