/** Every free tool, once: the hub page, its structured data and the cross-links read this (free_tools_spec.md §6). */
export const HUB_PATH = "/outils-gratuits";
export const HUB_TITLE = "Outils gratuits pour un déménagement ou un transport";
export const HUB_DESCRIPTION =
  "Cinq outils gratuits : volume en m³, inventaire, étiquettes de cartons, poids volumétrique et mètre plancher. Sans compte, sans e-mail, en français.";

export const TOOLS = [
  { href: "/calcul-volume-demenagement", name: "Calcul du volume en m³", use: "Additionnez vos meubles et vos cartons, et voyez quel véhicule prévoir.", when: "Avant de demander un prix" },
  { href: "/inventaire-demenagement", name: "Inventaire de déménagement", use: "Listez vos biens en ligne, ou prenez le fichier Excel ou PDF.", when: "Trois semaines avant" },
  { href: "/etiquettes-carton-demenagement", name: "Étiquettes de cartons", use: "Imprimez des étiquettes numérotées, une couleur par pièce.", when: "Quand vous faites les cartons" },
  { href: "/calcul-poids-volumetrique", name: "Poids volumétrique", use: "Voyez le poids qu'un transporteur de colis va vraiment compter.", when: "Pour envoyer un colis" },
  { href: "/calcul-metre-plancher", name: "Mètre plancher", use: "Voyez la longueur de camion que vos palettes occupent.", when: "Pour envoyer des palettes" },
] as const;
