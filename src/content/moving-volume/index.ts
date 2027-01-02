/**
 * The moving-volume calculator, as data and pure functions
 * (docs/specs/moving_volume_spec.md). French only, like the guides.
 *
 * Every volume is computed from the dimensions printed next to the item, so a
 * visitor can check it with a tape measure. No figure here is a statistic: the
 * example homes are lists of these same items, added up.
 */

/** Length × width × height in centimetres. */
type Box = readonly [number, number, number];

export interface VolumeItem {
  id: string;
  label: string;
  /** One box, or several for something carried in parts (a corner sofa). */
  boxes: readonly Box[];
}

export interface VolumeRoom {
  id: string;
  label: string;
  items: readonly VolumeItem[];
}

export const ROOMS = [
  {
    id: "salon",
    label: "Salon",
    items: [
      { id: "canape2", label: "Canapé 2 places", boxes: [[160, 90, 85]] },
      { id: "canape3", label: "Canapé 3 places", boxes: [[210, 95, 85]] },
      { id: "canapeAngle", label: "Canapé d'angle, en deux parties", boxes: [[220, 95, 85], [140, 95, 85]] },
      { id: "fauteuil", label: "Fauteuil", boxes: [[85, 85, 95]] },
      { id: "tableBasse", label: "Table basse", boxes: [[110, 60, 45]] },
      { id: "meubleTv", label: "Meuble TV", boxes: [[150, 40, 50]] },
      { id: "television", label: "Télévision emballée", boxes: [[130, 20, 85]] },
      { id: "bibliotheque", label: "Bibliothèque", boxes: [[80, 30, 200]] },
      { id: "buffet", label: "Buffet", boxes: [[160, 45, 90]] },
    ],
  },
  {
    id: "cuisine",
    label: "Cuisine et repas",
    items: [
      { id: "table", label: "Table à manger, montée", boxes: [[160, 90, 75]] },
      { id: "chaise", label: "Chaise", boxes: [[45, 50, 90]] },
      { id: "refrigerateur", label: "Réfrigérateur-congélateur", boxes: [[60, 65, 185]] },
      { id: "petitFrigo", label: "Petit réfrigérateur", boxes: [[55, 60, 85]] },
      { id: "laveLinge", label: "Lave-linge", boxes: [[60, 60, 85]] },
      { id: "laveVaisselle", label: "Lave-vaisselle", boxes: [[60, 60, 85]] },
      { id: "cuisiniere", label: "Cuisinière", boxes: [[60, 60, 90]] },
      { id: "microOndes", label: "Four à micro-ondes", boxes: [[50, 40, 30]] },
    ],
  },
  {
    id: "chambre",
    label: "Chambre et bureau",
    items: [
      { id: "matelas1", label: "Matelas 90 × 190", boxes: [[190, 90, 20]] },
      { id: "matelas2", label: "Matelas 140 × 190", boxes: [[190, 140, 20]] },
      { id: "matelas160", label: "Matelas 160 × 200", boxes: [[200, 160, 25]] },
      { id: "sommier2", label: "Sommier 140 × 190", boxes: [[190, 140, 20]] },
      { id: "litDemonte", label: "Cadre de lit, démonté", boxes: [[200, 40, 25]] },
      { id: "armoireMontee", label: "Armoire 2 portes, montée", boxes: [[100, 60, 200]] },
      { id: "armoireDemontee", label: "Armoire 2 portes, démontée", boxes: [[200, 60, 25]] },
      { id: "commode", label: "Commode", boxes: [[80, 45, 85]] },
      { id: "chevet", label: "Table de chevet", boxes: [[45, 40, 55]] },
      { id: "bureau", label: "Bureau", boxes: [[120, 60, 75]] },
      { id: "chaiseBureau", label: "Chaise de bureau", boxes: [[65, 65, 110]] },
    ],
  },
  {
    id: "cartons",
    label: "Cartons, valises et extérieur",
    items: [
      { id: "carton", label: "Carton standard", boxes: [[55, 35, 30]] },
      { id: "cartonLivres", label: "Carton à livres", boxes: [[35, 28, 30]] },
      { id: "penderie", label: "Carton penderie", boxes: [[50, 50, 100]] },
      { id: "valise", label: "Grande valise", boxes: [[75, 50, 30]] },
      { id: "velo", label: "Vélo", boxes: [[180, 60, 105]] },
      { id: "barbecue", label: "Barbecue", boxes: [[110, 60, 110]] },
      { id: "tableJardin", label: "Table de jardin", boxes: [[150, 90, 75]] },
    ],
  },
] as const satisfies readonly VolumeRoom[];

export type ItemId = (typeof ROOMS)[number]["items"][number]["id"];
export type Quantities = Partial<Record<ItemId, number>>;

export const ITEMS = ROOMS.flatMap((room) => room.items as readonly VolumeItem[]);
const BY_ID = new Map(ITEMS.map((item) => [item.id, item]));

export const MAX_QUANTITY = 200;

/** Room left between objects that do not fit each other. Ours, and said so on the page. */
export const LOADING_MARGIN = 0.15;

/** Cubic metres of one item. */
export const itemVolume = (item: VolumeItem) =>
  item.boxes.reduce((sum, [l, w, h]) => sum + (l * w * h) / 1_000_000, 0);

export const dimensions = (item: VolumeItem) =>
  `${item.boxes.map((box) => box.join(" × ")).join(" + ")} cm`;

/** What is typed in a quantity box: a whole number from 0 to the cap. */
export function quantity(value: unknown): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(MAX_QUANTITY, Math.max(0, n)) : 0;
}

export function objectsVolume(quantities: Quantities): number {
  return Object.entries(quantities).reduce((sum, [id, n]) => {
    const item = BY_ID.get(id);
    return item ? sum + itemVolume(item) * quantity(n) : sum;
  }, 0);
}

/** Objects plus the loading margin, rounded up to the half cubic metre. */
export const volumeToPlan = (quantities: Quantities) =>
  Math.ceil(Number((objectsVolume(quantities) * (1 + LOADING_MARGIN) * 2).toFixed(6))) / 2;

const VEHICLES = [
  { max: 3, label: "une petite camionnette d'environ 3 m³" },
  { max: 6, label: "un fourgon d'environ 6 m³" },
  { max: 9, label: "un fourgon d'environ 9 m³" },
  { max: 12, label: "un grand fourgon d'environ 12 m³" },
  { max: 20, label: "un camion avec caisse d'environ 20 m³" },
] as const;

/** The smallest usual van that holds it, or nothing above 20 m³. */
export const vehicleFor = (volume: number) =>
  volume > 0 ? (VEHICLES.find((v) => volume <= v.max)?.label ?? null) : null;

export const formatVolume = (volume: number) =>
  `${volume.toLocaleString("fr-FR", { maximumFractionDigits: volume < 1 ? 2 : 1 })} m³`;

/** The list in words, for the request's description. */
export function inventoryText(quantities: Quantities): string {
  const lines = ITEMS.flatMap((item) => {
    const n = quantity(quantities[item.id as ItemId]);
    return n > 0 ? [`- ${n} × ${item.label} (${dimensions(item)})`] : [];
  });
  return [`Volume à prévoir : environ ${formatVolume(volumeToPlan(quantities))}`, ...lines].join("\n");
}

/** The request form on « Déménagement », with the volume in its title. */
export function requestHref(quantities: Quantities): string {
  const volume = volumeToPlan(quantities);
  const query = new URLSearchParams({ type: "moving" });
  if (volume > 0) query.set("title", `Déménagement, environ ${formatVolume(volume).replace(/\s/g, " ")}`);
  return `/create?${query}`;
}

/** Example homes: starting points to correct, not averages. */
export const EXAMPLES = [
  {
    id: "studio",
    label: "Studio",
    note: "une personne, peu de meubles",
    quantities: { canape2: 1, tableBasse: 1, table: 1, chaise: 2, petitFrigo: 1, laveLinge: 1, microOndes: 1, matelas2: 1, litDemonte: 1, commode: 1, carton: 15, cartonLivres: 4, valise: 2 },
  },
  {
    id: "t2",
    label: "Deux pièces",
    note: "un couple",
    quantities: { canape3: 1, tableBasse: 1, meubleTv: 1, television: 1, bibliotheque: 1, table: 1, chaise: 4, refrigerateur: 1, laveLinge: 1, microOndes: 1, matelas2: 1, sommier2: 1, armoireDemontee: 1, commode: 1, chevet: 2, bureau: 1, chaiseBureau: 1, carton: 30, cartonLivres: 8, penderie: 2, valise: 2 },
  },
  {
    id: "t3",
    label: "Trois pièces",
    note: "un couple et un enfant",
    quantities: { canape3: 1, fauteuil: 1, tableBasse: 1, meubleTv: 1, television: 1, bibliotheque: 2, buffet: 1, table: 1, chaise: 6, refrigerateur: 1, laveLinge: 1, laveVaisselle: 1, cuisiniere: 1, microOndes: 1, matelas1: 1, matelas160: 1, litDemonte: 2, armoireDemontee: 2, commode: 2, chevet: 2, bureau: 1, chaiseBureau: 1, carton: 45, cartonLivres: 12, penderie: 4, valise: 3, velo: 2 },
  },
  {
    id: "maison",
    label: "Maison, trois chambres",
    note: "une famille, avec un jardin",
    quantities: { canapeAngle: 1, fauteuil: 2, tableBasse: 1, meubleTv: 1, television: 1, bibliotheque: 3, buffet: 1, table: 1, chaise: 8, refrigerateur: 1, laveLinge: 1, laveVaisselle: 1, cuisiniere: 1, microOndes: 1, matelas1: 2, matelas160: 1, sommier2: 1, litDemonte: 3, armoireMontee: 1, armoireDemontee: 3, commode: 3, chevet: 4, bureau: 2, chaiseBureau: 2, carton: 70, cartonLivres: 20, penderie: 6, valise: 4, velo: 4, barbecue: 1, tableJardin: 1 },
  },
] as const satisfies readonly { id: string; label: string; note: string; quantities: Quantities }[];

export const PAGE_PATH = "/calcul-volume-demenagement";
export const PAGE_TITLE = "Calcul du volume d'un déménagement en m³ : simulateur gratuit";
export const PAGE_DESCRIPTION =
  "Calculez en m³ le volume de votre déménagement, meuble par meuble, avec les dimensions affichées. Studio, deux pièces, maison : voyez quel véhicule prévoir.";

/** Where the calculator stops, and what a request adds (free_tools_spec.md §1). */
export const LIMITS = [
  { stops: "Il additionne des m³, il ne donne pas de prix.", next: "Des transporteurs vérifiés vous envoient leur prix." },
  { stops: "Il ne voit ni les étages, ni l'ascenseur, ni la rue.", next: "Vous les indiquez une fois dans la demande, avec vos photos." },
  { stops: "Il ne réserve ni camion ni date.", next: "Chaque offre indique un créneau et un véhicule." },
  { stops: "Il ne montre pas l'état des meubles au départ.", next: "Le transporteur les photographie au retrait, puis à la livraison." },
] as const;

export const FAQ = [
  {
    question: "Comment calculer le volume d'un meuble en m³ ?",
    answer:
      "Multipliez la longueur, la largeur et la hauteur en mètres. Une commode de 0,80 × 0,45 × 0,85 m occupe 0,31 m³. Pour un meuble démonté, mesurez la pile de panneaux, pas le meuble monté.",
  },
  {
    question: "Faut-il compter l'espace perdu dans le camion ?",
    answer:
      "Oui. Des objets de formes différentes laissent des vides. Le calculateur ajoute 15 %, puis arrondit au demi-mètre cube supérieur. C'est notre marge de prudence, pas une règle officielle.",
  },
  {
    question: "Combien de cartons rentrent dans un mètre cube ?",
    answer:
      "Un carton standard de 55 × 35 × 30 cm occupe environ 0,06 m³ : comptez 17 cartons bien empilés par mètre cube. Pour les livres, prenez de petits cartons, car le poids devient vite trop lourd à porter.",
  },
  {
    question: "Le volume suffit-il pour obtenir un prix ?",
    answer:
      "Non. Les transporteurs regardent aussi la distance, les étages, l'ascenseur, les objets lourds et la date. Donnez le volume et votre liste dans la demande : les offres que vous recevrez seront plus faciles à comparer.",
  },
] as const;
