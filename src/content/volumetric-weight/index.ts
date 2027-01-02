/**
 * The volumetric-weight calculator, as data and pure functions
 * (docs/specs/free_tools_spec.md §4). French only, like the guides.
 *
 * Two rules, each with its source: parcels sent by air or express, and stackable
 * goods by road. A carrier's own terms always win, and the page says so.
 */
export const PARCEL_DIVISOR = 5000;
export const ROAD_KG_PER_M3 = 333;
export const MAX_LINES = 6;
export const PARCEL_SOURCE = "https://www.sendcloud.com/fr/blog/poids-volumetrique/";
export const ROAD_SOURCE =
  "https://www.dsv.com/fr-fr/aide/faq/poids-et-volume-de-vos-envois/calculer-poids-et-volume-envois-routiers";

export type Mode = "parcel" | "road";
export const MODES: readonly { id: Mode; label: string }[] = [
  { id: "parcel", label: "Colis express ou aérien (÷ 5 000)" },
  { id: "road", label: "Route, marchandise gerbable (333 kg par m³)" },
];

export interface Parcel {
  length: string;
  width: string;
  height: string;
  weight: string;
  count: string;
}
export const EXAMPLE: Parcel = { length: "60", width: "40", height: "40", weight: "8", count: "1" };
export const emptyParcel = (): Parcel => ({ length: "", width: "", height: "", weight: "", count: "1" });

/** What someone typed, as a number: « 12,5 » reads, anything else is nothing. */
export function amount(value: string): number {
  const text = value.replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : 0;
}

/** Kilograms, for one object measured in centimetres. */
export const volumetric = (length: number, width: number, height: number, mode: Mode) =>
  mode === "parcel" ? (length * width * height) / PARCEL_DIVISOR : ((length * width * height) / 1_000_000) * ROAD_KG_PER_M3;

export function readParcel(parcel: Parcel, mode: Mode) {
  const [length, width, height] = [amount(parcel.length), amount(parcel.width), amount(parcel.height)];
  const count = Math.min(999, Math.floor(amount(parcel.count)));
  if (!length || !width || !height || !count) return null;
  const real = amount(parcel.weight);
  const one = volumetric(length, width, height, mode);
  return { count, real, volumetric: one, charged: Math.max(real, one), volume: (length * width * height) / 1_000_000 };
}

export function total(parcels: readonly Parcel[], mode: Mode) {
  const read = parcels.slice(0, MAX_LINES).map((p) => readParcel(p, mode)).filter((r) => r !== null);
  const sum = (pick: (r: (typeof read)[number]) => number) => Number(read.reduce((n, r) => n + pick(r) * r.count, 0).toFixed(6));
  return { count: sum(() => 1), real: sum((r) => r.real), volumetric: sum((r) => r.volumetric), charged: sum((r) => r.charged), volume: sum((r) => r.volume) };
}

export const formatNumber = (n: number, digits = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

/** The request form with the parcels already in its title. */
export function requestHref(parcels: readonly Parcel[], mode: Mode): string {
  const sum = total(parcels, mode);
  if (!sum.count) return "/create";
  const title = [
    `${sum.count} colis`,
    `${formatNumber(sum.volume, sum.volume < 1 ? 2 : 1)} m³`,
    ...(sum.real > 0 ? [`${formatNumber(sum.real)} kg`] : []),
  ].join(", ");
  return `/create?${new URLSearchParams({ title: title.replace(/\s/g, " ") })}`;
}

/** Common sizes: the table on the page, computed. */
export const SIZES: readonly { label: string; box: readonly [number, number, number] }[] = [
  { label: "Petit carton", box: [30, 20, 20] },
  { label: "Carton à livres", box: [35, 27, 30] },
  { label: "Carton standard", box: [55, 35, 30] },
  { label: "Grand carton", box: [60, 40, 40] },
  { label: "Carton très volumineux", box: [80, 60, 60] },
];

export const PAGE_PATH = "/calcul-poids-volumetrique";
export const PAGE_TITLE = "Calcul du poids volumétrique d'un colis : gratuit, en ligne";
export const PAGE_DESCRIPTION =
  "Calculez le poids volumétrique d'un colis : longueur × largeur × hauteur ÷ 5 000, ou 333 kg par m³ par la route. Voyez le poids qui sera compté.";

export const LIMITS = [
  { stops: "Il donne un poids, pas un prix.", next: "Des transporteurs vérifiés vous envoient leur prix pour votre trajet." },
  { stops: "Il ne connaît pas les conditions de chaque transporteur.", next: "Vous comparez des offres complètes, sans refaire le calcul." },
  { stops: `Il s'arrête à ${MAX_LINES} formats de colis.`, next: "Vous décrivez tout l'envoi une seule fois, avec vos photos." },
  { stops: "Il ne dit pas qui prend un objet trop grand pour un colis.", next: "Un meuble ou une palette se publie de la même façon." },
] as const;

export const FAQ = [
  {
    question: "Comment calculer le poids volumétrique ?",
    answer:
      "Multipliez la longueur, la largeur et la hauteur en centimètres, puis divisez par 5 000. Un carton de 60 × 40 × 40 cm donne 96 000 ÷ 5 000 = 19,2 kg.",
  },
  {
    question: "Quel poids le transporteur va-t-il compter ?",
    answer:
      "Le plus élevé des deux : le poids réel ou le poids volumétrique. Un carton de 60 × 40 × 40 cm qui pèse 8 kg est compté 19,2 kg chez un transporteur qui applique cette règle.",
  },
  {
    question: "Le poids volumétrique s'applique-t-il toujours ?",
    answer:
      "Non. Selon Sendcloud, Mondial Relay et GLS ne l'appliquent pas, et Colissimo et Chronopost le réservent aux envois par avion. Les conditions changent : vérifiez celles de votre transporteur avant d'envoyer.",
  },
  {
    question: "Comment réduire le poids volumétrique ?",
    answer:
      "Prenez un carton à la taille de l'objet, démontez ce qui se démonte et évitez le vide. Baisser un carton de 60 × 40 × 40 cm à 30 cm de haut fait passer de 19,2 à 14,4 kg.",
  },
] as const;
