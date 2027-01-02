/**
 * The moving inventory, as data and pure functions
 * (docs/specs/free_tools_spec.md §3). French only, like the guides.
 *
 * What the page says about customs is what Service-Public (F818) and the French
 * customs say, each linked beside the sentence. Nothing here is legal advice.
 */
/** The online list stops here; the Excel file goes on to 300. */
export const MAX_LINES = 20;
export const FILE_LINES = 300;
export const XLSX_PATH = "/modeles/inventaire-demenagement.xlsx";
export const PDF_PATH = "/modeles/inventaire-demenagement.pdf";
export const ENTRY_SOURCE = "https://www.service-public.gouv.fr/particuliers/vosdroits/F818";
export const EXIT_SOURCE =
  "https://www.douane.gouv.fr/demarche/vous-souhaitez-connaitre-les-demarches-effectuer-lors-du-transfert-de-votre-residence";

export const ROOMS = ["Salon", "Cuisine", "Chambre", "Bureau", "Salle de bain", "Cave, garage", "Cartons"] as const;
export type Room = (typeof ROOMS)[number];

/** One tap each: the lines nearly every home starts with. */
export const SUGGESTIONS: readonly { room: Room; label: string }[] = [
  { room: "Salon", label: "Canapé" },
  { room: "Salon", label: "Télévision" },
  { room: "Cuisine", label: "Réfrigérateur" },
  { room: "Cuisine", label: "Lave-linge" },
  { room: "Chambre", label: "Lit et matelas" },
  { room: "Chambre", label: "Armoire" },
  { room: "Bureau", label: "Bureau" },
  { room: "Cartons", label: "Cartons de livres" },
];

export interface Entry {
  id: number;
  room: Room;
  label: string;
  count: number;
  /** Euros for one, as the owner estimates it; null when left blank. */
  value: number | null;
}

/** A whole number from 1 to 999. */
export function count(text: string): number {
  const n = Math.floor(Number(text.replace(/\s/g, "")));
  return Number.isFinite(n) ? Math.min(999, Math.max(1, n)) : 1;
}

/** « 1 200,50 » reads; an empty or unreadable box is no value, never zero. */
export function money(text: string): number | null {
  const clean = text.replace(/[\s€]/g, "").replace(",", ".");
  return /^\d{1,7}(\.\d{1,2})?$/.test(clean) ? Number(clean) : null;
}

export const formatMoney = (n: number) =>
  n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

export function summary(entries: readonly Entry[]) {
  return {
    objects: entries.reduce((n, e) => n + e.count, 0),
    value: entries.reduce((n, e) => n + e.count * (e.value ?? 0), 0),
    withoutValue: entries.filter((e) => e.value === null).length,
  };
}

/** The list in words, grouped by room, to paste in an e-mail or a request. */
export function inventoryText(entries: readonly Entry[]): string {
  const { objects, value } = summary(entries);
  const rooms = ROOMS.flatMap((room) => {
    const own = entries.filter((e) => e.room === room);
    return own.length
      ? [`${room} :`, ...own.map((e) => `- ${e.count} × ${e.label}${e.value === null ? "" : ` (${formatMoney(e.value)} l'unité)`}`)]
      : [];
  });
  return [`Inventaire : ${objects} objet${objects > 1 ? "s" : ""}${value > 0 ? `, valeur estimée ${formatMoney(value)}` : ""}`, ...rooms].join("\n");
}

/** The moving request with the number of objects in its title — never their value, which would be public. */
export function requestHref(entries: readonly Entry[]): string {
  const { objects } = summary(entries);
  const query = new URLSearchParams({ type: "moving" });
  if (objects > 0) query.set("title", `Déménagement, ${objects} objet${objects > 1 ? "s" : ""} à transporter`);
  return `/create?${query}`;
}

export const PAGE_PATH = "/inventaire-demenagement";
export const PAGE_TITLE = "Inventaire de déménagement : modèle Excel et PDF gratuit";
export const PAGE_DESCRIPTION =
  "Faites l'inventaire de votre déménagement en ligne, ou prenez le modèle Excel ou PDF à imprimer. Avec ce que la douane demande pour un départ à l'étranger.";

export const LIMITS = [
  { stops: `En ligne, la liste s'arrête à ${MAX_LINES} lignes et s'efface quand vous fermez la page.`, next: `Le fichier Excel gratuit en garde ${FILE_LINES}, chez vous.` },
  { stops: "Il ne dit pas ce que coûtera le transport.", next: "Publiez une demande : des transporteurs vérifiés vous envoient leur prix." },
  { stops: "Il ne montre pas l'état des meubles le jour du départ.", next: "Le transporteur photographie ce qu'il prend, au retrait puis à la livraison." },
  { stops: "Il ne réserve ni camion ni date.", next: "Chaque offre indique un créneau et un véhicule ; vous ne payez qu'en acceptant." },
] as const;

export const FAQ = [
  {
    question: "Que faut-il écrire dans un inventaire de déménagement ?",
    answer:
      "Une ligne par objet ou par lot de cartons : la pièce, la désignation, la quantité, l'état et la valeur estimée. Numérotez les cartons et reportez le numéro dans la liste : vous verrez tout de suite s'il en manque un.",
  },
  {
    question: "Comment estimer la valeur d'un meuble ?",
    answer:
      "Notez ce qu'il vaut aujourd'hui, pas son prix d'achat : regardez le prix d'objets semblables d'occasion. Gardez les factures et des photos des objets de valeur, et demandez à votre assureur ce qu'il accepte comme preuve.",
  },
  {
    question: "L'inventaire est-il obligatoire ?",
    answer:
      "Pour s'installer en France depuis un pays hors de l'Union européenne, oui : Service-Public demande un inventaire détaillé, estimatif, daté et signé, en deux exemplaires. Pour un déménagement en France, il sert surtout à recevoir des offres justes et à vérifier l'arrivée.",
  },
  {
    question: "Faut-il montrer la valeur des objets aux transporteurs ?",
    answer:
      "Pas dans le texte public de votre demande. Indiquez les objets, leurs dimensions et ceux qui sont fragiles. Gardez la valeur pour votre assurance, la douane ou le transporteur que vous avez choisi.",
  },
] as const;
