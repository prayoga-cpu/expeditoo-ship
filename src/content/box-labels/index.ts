/**
 * Printable labels for moving boxes, as data and pure functions
 * (docs/specs/free_tools_spec.md §5). French only, like the guides.
 */
export const MAX_LABELS = 48;
export const PER_PAGE = 8;

export const ROOMS = [
  { id: "salon", label: "Salon", colour: "#1d4ed8" },
  { id: "cuisine", label: "Cuisine", colour: "#b45309" },
  { id: "chambre1", label: "Chambre 1", colour: "#047857" },
  { id: "chambre2", label: "Chambre 2", colour: "#7e22ce" },
  { id: "bain", label: "Salle de bain", colour: "#0e7490" },
  { id: "bureau", label: "Bureau", colour: "#4d7c0f" },
  { id: "cave", label: "Cave, garage", colour: "#374151" },
] as const;
export type RoomId = (typeof ROOMS)[number]["id"];

export interface Row {
  boxes: number;
  fragile: number;
}
export type Counts = Partial<Record<RoomId, Row>>;
export const EXAMPLE: Counts = { salon: { boxes: 4, fragile: 1 }, cuisine: { boxes: 6, fragile: 3 }, chambre1: { boxes: 4, fragile: 0 } };

/** A whole number from 0 to the limit. */
export function whole(value: unknown): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(MAX_LABELS, Math.max(0, n)) : 0;
}

export interface Label {
  room: string;
  colour: string;
  /** Its place in the room, and how many the room has: « 2 / 6 ». */
  index: number;
  of: number;
  /** Its number in the whole move. */
  number: number;
  fragile: boolean;
}

/** One label per box, numbered through the move; the fragile ones come first in each room. */
export function labels(counts: Counts): { total: number; list: Label[] } {
  const all = ROOMS.flatMap((room) => {
    const row = counts[room.id];
    const boxes = whole(row?.boxes);
    return Array.from({ length: boxes }, (_, i) => ({ room: room.label, colour: room.colour, index: i + 1, of: boxes, fragile: i < whole(row?.fragile) }));
  }).map((label, i) => ({ ...label, number: i + 1 }));
  return { total: all.length, list: all.slice(0, MAX_LABELS) };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A4 pages of eight labels. What is typed is escaped. */
export function labelsHtml(list: readonly Label[], total: number, name: string): string {
  const cards = list.map(
    (l) => `<div class="l"><div class="r" style="background:${l.colour}">${esc(l.room)}</div>${l.fragile ? '<div class="f">FRAGILE · HAUT ↑</div>' : ""}
<div class="n"><b>${l.index} / ${l.of}</b><span>Carton n° ${l.number} sur ${total}</span></div><div class="c">Contenu :</div>${name ? `<div class="w">${esc(name)}</div>` : ""}</div>`
  );
  const pages = Array.from({ length: Math.ceil(cards.length / PER_PAGE) }, (_, i) => `<section>${cards.slice(i * PER_PAGE, (i + 1) * PER_PAGE).join("")}</section>`);
  return page("Étiquettes de déménagement", pages.join(""));
}

/** One A4 sheet with four large « FRAGILE » signs. */
export const fragileHtml = () =>
  page("Étiquettes fragile", `<section class="big">${'<div class="l"><div class="f">FRAGILE</div><div class="a">↑ ↑</div><div class="h">HAUT</div></div>'.repeat(4)}</section>`);

const page = (title: string, body: string) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title><style>
@page{size:A4;margin:8mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:"Helvetica Neue",Arial,sans-serif;color:#111}
section{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);gap:4mm;height:280mm;break-after:page}section:last-child{break-after:auto}
.l{border:.4mm dashed #999;border-radius:3mm;padding:4mm;display:flex;flex-direction:column;overflow:hidden}.r{color:#fff;font-weight:700;font-size:19pt;padding:1.5mm 3mm;border-radius:2mm}
.f{margin-top:2mm;background:#c81e1e;color:#fff;font-weight:700;font-size:13pt;text-align:center;padding:1mm;border-radius:2mm}.n{display:flex;justify-content:space-between;align-items:baseline;margin-top:2mm}.n b{font-size:16pt}.n span{font-size:9.5pt;color:#444}
.c{flex:1;margin-top:1.5mm;font-size:9.5pt;color:#444;border-bottom:.3mm solid #aaa}.w{margin-top:1.5mm;font-size:9pt;color:#444}
.big{grid-template-rows:1fr 1fr}.big .l{justify-content:center;text-align:center}.big .f{font-size:34pt;padding:5mm;margin:0}.a{font-size:60pt;line-height:1.1}.h{font-size:24pt;font-weight:700}</style></head><body>${body}</body></html>`;

export const PAGE_PATH = "/etiquettes-carton-demenagement";
export const PAGE_TITLE = "Étiquettes de carton de déménagement à imprimer, gratuites";
export const PAGE_DESCRIPTION =
  "Créez vos étiquettes de déménagement à imprimer : une couleur par pièce, cartons numérotés et étiquettes « fragile ». Gratuit, sans compte, sur feuilles A4.";

export const LIMITS = [
  { stops: `Il s'arrête à ${MAX_LABELS} étiquettes et ne garde pas votre liste.`, next: "L'inventaire Excel gratuit garde 300 lignes, avec l'état de chaque objet." },
  { stops: "Une étiquette ne protège pas un carton.", next: "Le transporteur photographie ce qu'il prend, au retrait puis à la livraison." },
  { stops: "Il ne dit ni le volume, ni le prix du transport.", next: "Publiez votre déménagement : des transporteurs vérifiés vous envoient leur prix." },
] as const;

export const FAQ = [
  {
    question: "Que faut-il écrire sur un carton de déménagement ?",
    answer:
      "La pièce d'arrivée, un numéro et le contenu en deux ou trois mots. Le numéro permet de vérifier qu'il n'en manque aucun. N'écrivez pas « bijoux » ou « ordinateur » : mettez seulement le numéro et notez le détail dans votre inventaire.",
  },
  {
    question: "Où coller l'étiquette ?",
    answer:
      "Sur un petit côté, pas sur le dessus : les cartons seront empilés. Collez-en une deuxième sur le côté opposé si vous en avez assez.",
  },
  {
    question: "Quel papier utiliser ?",
    answer:
      "Du papier ordinaire et du ruban adhésif transparent suffisent. Imprimez en couleur si possible : la couleur de la pièce se voit de loin.",
  },
  {
    question: "« Fragile » suffit-il à protéger un objet ?",
    answer:
      "Non. Le mot prévient, l'emballage protège. Calez l'objet pour que rien ne bouge, et signalez les objets fragiles au transporteur avant le départ.",
  },
] as const;
