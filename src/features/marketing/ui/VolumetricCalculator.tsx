"use client";

import { useState } from "react";
import Link from "next/link";
import { EXAMPLE, MAX_LINES, MODES, emptyParcel, formatNumber, readParcel, requestHref, total, type Mode, type Parcel } from "@/content/volumetric-weight";
import { LP_BTN_GHOST, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/** The calculator itself (docs/specs/free_tools_spec.md §4). French only, like the guides. */
const FIELD =
  "h-10 w-full min-w-0 rounded-lg border border-[var(--lp-line2)] bg-transparent px-2.5 text-[16px] text-[var(--lp-text)]";
const LABEL = "flex min-w-0 flex-col justify-end gap-1 text-[12px] text-[var(--lp-muted)] sm:text-[13px]";
const FIELDS: readonly { key: keyof Parcel; label: string }[] = [
  { key: "length", label: "Longueur (cm)" },
  { key: "width", label: "Largeur (cm)" },
  { key: "height", label: "Hauteur (cm)" },
  { key: "weight", label: "Poids réel (kg)" },
  { key: "count", label: "Nombre" },
];

export function VolumetricCalculator() {
  const [mode, setMode] = useState<Mode>("parcel");
  const [parcels, setParcels] = useState<readonly (Parcel & { id: number })[]>([{ ...EXAMPLE, id: 0 }]);
  const sum = total(parcels, mode);

  return (
    <section aria-labelledby="calculateur" className="flex flex-col gap-4">
      <h2 id="calculateur" className={LP_H3}>
        Vos colis
      </h2>
      <label className={`${LABEL} max-w-[420px]`}>
        Règle de calcul
        <select value={mode} onChange={(event) => setMode(event.target.value as Mode)} className={`${FIELD} bg-[var(--lp-card)]`}>
          {MODES.map((m) => (
            <option key={m.id} value={m.id} className="text-black">
              {m.label}
            </option>
          ))}
        </select>
      </label>
      {parcels.map((parcel, index) => {
        const read = readParcel(parcel, mode);
        return (
          <fieldset key={parcel.id} className={`${LP_CARD} m-0 min-w-0 gap-3 max-sm:p-3`}>
            <legend className="sr-only">Colis, ligne {index + 1}</legend>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {FIELDS.map((field) => (
                <label key={field.key} className={LABEL}>
                  {field.label}
                  <input
                    inputMode="decimal"
                    value={parcel[field.key]}
                    onChange={(event) => setParcels((all) => all.map((p) => (p.id === parcel.id ? { ...p, [field.key]: event.target.value } : p)))}
                    className={FIELD}
                  />
                </label>
              ))}
            </div>
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 text-[14px] text-[var(--lp-text)]">
              <span>
                {read
                  ? `Un colis : ${formatNumber(read.volumetric)} kg volumétriques, compté ${formatNumber(read.charged)} kg`
                  : "Indiquez les trois dimensions."}
              </span>
              {parcels.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Supprimer la ligne ${index + 1}`}
                  onClick={() => setParcels((all) => all.filter((p) => p.id !== parcel.id))}
                  className="h-9 px-2 text-[14px] text-[var(--lp-muted)] underline underline-offset-2"
                >
                  Supprimer
                </button>
              ) : null}
            </div>
          </fieldset>
        );
      })}
      {parcels.length < MAX_LINES ? (
        <button
          type="button"
          onClick={() => setParcels((all) => [...all, { ...emptyParcel(), id: Math.max(...all.map((p) => p.id)) + 1 }])}
          className={`${LP_BTN_GHOST} h-10 self-start px-4 text-[14px]`}
        >
          Ajouter un autre format
        </button>
      ) : (
        <p className="m-0 text-[14px] text-[var(--lp-muted)]">
          L&apos;outil gratuit s&apos;arrête à {MAX_LINES} formats. Pour un envoi plus varié, décrivez-le dans une demande.
        </p>
      )}
      <div className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <div role="status" aria-live="polite" className="flex flex-col gap-1">
          <strong className="text-[18px] text-[var(--lp-text)] sm:text-[22px]">
            {sum.count ? `Poids compté : ${formatNumber(sum.charged)} kg` : "Indiquez un colis pour voir le résultat"}
          </strong>
          {sum.count ? (
            <span className="text-[13px] text-[var(--lp-muted)] sm:text-[14px]">
              {sum.count} colis, {formatNumber(sum.volume, 2)} m³. Poids réel : {formatNumber(sum.real)} kg. Poids volumétrique : {formatNumber(sum.volumetric)} kg.
            </span>
          ) : null}
        </div>
        <Link href={requestHref(parcels, mode)} className={`${LP_BTN_PRIMARY} self-start px-5 py-2.5 text-[14px] sm:text-[15px]`}>
          Recevoir des offres
        </Link>
      </div>
    </section>
  );
}
