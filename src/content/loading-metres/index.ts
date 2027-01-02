/**
 * The loading-metre calculator, as data and pure functions
 * (docs/specs/free_tools_spec.md §2). French only, like the guides.
 *
 * One rule, published by DSV: length × width ÷ 2.4, the inside width of a lorry
 * in metres. Everything else on the page is computed from it.
 */
export const TRAILER_WIDTH = 2.4;
/** The usual length of a semi-trailer's floor. */
export const TRAILER_LENGTH = 13.6;
/**
 * DSV's rule for goods nothing can be stacked on. Its page states 1,750 and then
 * works its example with 1,800: we use the rule, and the page says so.
 */
export const DSV_KG_PER_METRE = 1750;
/** DSV's rule for stackable goods, by volume. */
export const DSV_KG_PER_M3 = 333;
/** The free tool stops here; a longer load is a request, not a sum. */
export const MAX_LINES = 6;
export const MAX_PALLETS = 99;
export const DSV_SOURCE =
  "https://www.dsv.com/fr-fr/aide/faq/poids-et-volume-de-vos-envois/calculer-poids-et-volume-envois-routiers";

export const FORMATS = [
  { id: "europe", label: "Europe, 80 × 120 cm", short: "80 × 120", length: 120, width: 80 },
  { id: "standard", label: "100 × 120 cm", short: "100 × 120", length: 120, width: 100 },
  { id: "half", label: "Demi-palette, 60 × 80 cm", short: "60 × 80", length: 80, width: 60 },
  { id: "custom", label: "Autres dimensions", short: "", length: 0, width: 0 },
] as const;
export type FormatId = (typeof FORMATS)[number]["id"];

export interface Line {
  format: FormatId;
  count: string;
  /** Centimetres, read only for « Autres dimensions ». */
  length: string;
  width: string;
  /** Kilograms, one pallet. */
  weight: string;
  stackable: boolean;
}

export const emptyLine = (format: FormatId = "europe"): Line => ({
  format,
  count: "1",
  length: "",
  width: "",
  weight: "",
  stackable: false,
});

/** What someone typed, as a number: « 1 200,5 » reads, anything else is nothing. */
export function amount(value: string): number {
  const text = value.replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : 0;
}

/** Loading metres of one pallet on the floor; sizes in centimetres. */
export const palletMetres = (length: number, width: number) => ((length / 100) * (width / 100)) / TRAILER_WIDTH;

export function readLine(line: Line) {
  const format = FORMATS.find((f) => f.id === line.format) ?? FORMATS[0];
  const custom = format.id === "custom";
  const length = custom ? amount(line.length) : format.length;
  const width = custom ? amount(line.width) : format.width;
  const count = Math.min(MAX_PALLETS, Math.floor(amount(line.count)));
  // Turned either way, one side has to fit across the lorry and the other along it.
  const tooBig =
    Math.min(length, width) > TRAILER_WIDTH * 100 || Math.max(length, width) > TRAILER_LENGTH * 100;
  const valid = count > 0 && length > 0 && width > 0 && !tooBig;
  // « Gerbable » is counted as two levels: one pallet out of two touches the floor.
  const onFloor = line.stackable ? Math.ceil(count / 2) : count;
  return {
    count: valid ? count : 0,
    metres: valid ? palletMetres(length, width) * onFloor : 0,
    weight: valid ? amount(line.weight) * count : 0,
    name: custom ? `${length} × ${width}` : format.short,
    tooBig,
  };
}

export function total(lines: readonly Line[]) {
  const read = lines.slice(0, MAX_LINES).map(readLine);
  const sum = (pick: (r: ReturnType<typeof readLine>) => number) => Number(read.reduce((n, r) => n + pick(r), 0).toFixed(6));
  const metres = sum((r) => r.metres);
  return {
    pallets: sum((r) => r.count),
    metres,
    weight: sum((r) => r.weight),
    /** Some pallets have no weight: the sum would be too low, so the page says so. */
    missingWeight: read.some((r) => r.count > 0 && r.weight === 0),
    /** Only for goods nothing can be stacked on; DSV weighs the others by volume. */
    volumetric: lines.slice(0, MAX_LINES).some((l) => l.stackable) ? null : metres * DSV_KG_PER_METRE,
    share: metres / TRAILER_LENGTH,
  };
}

export const formatNumber = (n: number, digits = 2) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
const plain = (text: string) => text.replace(/\s/g, " ");

/** The request form with the load already in its title. */
export function requestHref(lines: readonly Line[]): string {
  const sum = total(lines);
  if (!sum.pallets) return "/create";
  const names = [...new Set(lines.map(readLine).filter((r) => r.count > 0).map((r) => r.name))];
  const title = [
    `${sum.pallets} palette${sum.pallets > 1 ? "s" : ""}${names.length === 1 ? ` ${names[0]} cm` : ""}`,
    `${formatNumber(sum.metres)} m de plancher`,
    ...(sum.weight > 0 && !sum.missingWeight ? [`${formatNumber(sum.weight, 0)} kg`] : []),
  ].join(", ");
  return `/create?${new URLSearchParams({ title: plain(title) })}`;
}

/** How many fit in a full trailer, by rows: computed, so the table cannot drift. */
export function rowsInTrailer(across: number, along: number) {
  const perRow = Math.floor((TRAILER_WIDTH * 100) / across + 1e-9);
  const rows = Math.floor((TRAILER_LENGTH * 100) / along + 1e-9);
  return { perRow, rows, pallets: perRow * rows };
}
export const TRAILER_ROWS = [
  { label: "80 × 120, le grand côté en travers", ...rowsInTrailer(120, 80) },
  { label: "80 × 120, le petit côté en travers", ...rowsInTrailer(80, 120) },
  { label: "100 × 120, le grand côté en travers", ...rowsInTrailer(120, 100) },
] as const;

/** One row per number of pallets people ask about. */
export const COUNTS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 20] as const;

export const PAGE_PATH = "/calcul-metre-plancher";
export const PAGE_TITLE = "Calcul du mètre plancher : palettes 80 × 120 et 100 × 120";
export const PAGE_DESCRIPTION =
  "Calculez les mètres plancher de vos palettes avec la formule des transporteurs : Europe, 100 × 120 ou sur mesure, gerbables ou non. Tableau et exemples.";

export const LIMITS = [
  { stops: "Il donne une longueur de camion, pas un prix.", next: "Des transporteurs vérifiés vous envoient leur prix pour votre trajet." },
  { stops: "Il ne sait pas si un camion passe chez vous, ni s'il faut un hayon.", next: "Vous décrivez les deux adresses une fois ; chaque offre précise le véhicule." },
  { stops: `Il s'arrête à ${MAX_LINES} formats de palettes et ne dessine pas le plan de chargement.`, next: "Vous décrivez tout le chargement dans la demande, avec vos photos." },
  { stops: "Il ne réserve rien.", next: "Vous comparez les offres et ne payez qu'en acceptant l'une d'elles." },
] as const;

export const FAQ = [
  {
    question: "Comment calculer un mètre plancher ?",
    answer:
      "Multipliez la longueur par la largeur de la palette, en mètres, puis divisez par 2,4, la largeur intérieure d'un camion. Une palette Europe donne 0,80 × 1,20 ÷ 2,4 = 0,4 mètre plancher.",
  },
  {
    question: "Combien de mètres plancher pour une palette 100 × 120 ?",
    answer: "1,00 × 1,20 ÷ 2,4 = 0,5 mètre plancher. Deux palettes de ce format posées côte à côte occupent donc un mètre de camion.",
  },
  {
    question: "Les palettes gerbables comptent-elles pour moitié ?",
    answer:
      "Ce calculateur compte une palette gerbable sur deux au sol, soit deux niveaux. C'est possible seulement si la charge supporte le poids et si la hauteur passe. DSV considère en général qu'une marchandise de plus de 120 cm de haut n'est pas gerbable, et la compte comme si elle occupait toute la hauteur du camion.",
  },
  {
    question: "Le mètre plancher sert-il aussi pour une camionnette ?",
    answer:
      "Non. La formule suppose un camion de 2,4 m de large. Dans un fourgon, le passage entre les roues est plus étroit : donnez plutôt la longueur, la largeur, la hauteur et le poids de la palette.",
  },
] as const;
