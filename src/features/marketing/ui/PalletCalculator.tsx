"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DSV_KG_PER_M3,
  DSV_KG_PER_METRE,
  FORMATS,
  MAX_LINES,
  TRAILER_LENGTH,
  emptyLine,
  formatNumber,
  readLine,
  requestHref,
  total,
  type FormatId,
  type Line,
} from "@/content/loading-metres";
import { LP_BTN_GHOST, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/** The calculator itself (docs/specs/free_tools_spec.md §2). French only, like the guides. */
const FIELD =
  "h-10 w-full min-w-0 rounded-lg border border-[var(--lp-line2)] bg-transparent px-2.5 text-[16px] text-[var(--lp-text)]";
const LABEL = "flex min-w-0 flex-col gap-1 text-[12px] text-[var(--lp-muted)] sm:text-[13px]";

export function PalletCalculator() {
  const [lines, setLines] = useState<readonly (Line & { id: number })[]>([{ ...emptyLine(), id: 0 }]);
  const sum = total(lines);

  const change = (id: number, next: Partial<Line>) =>
    setLines((all) => all.map((line) => (line.id === id ? { ...line, ...next } : line)));

  return (
    <section aria-labelledby="calculateur" className="flex flex-col gap-4">
      <h2 id="calculateur" className={LP_H3}>
        Vos palettes
      </h2>
      <div className="flex flex-col gap-3">
        {lines.map((line, index) => {
          const number = index + 1;
          const read = readLine(line);
          return (
            <fieldset key={line.id} className={`${LP_CARD} m-0 min-w-0 gap-3 max-sm:p-3`}>
              <legend className="sr-only">Palettes, ligne {number}</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className={`${LABEL} col-span-2`}>
                  Format
                  <select
                    value={line.format}
                    onChange={(event) => change(line.id, { format: event.target.value as FormatId })}
                    className={`${FIELD} bg-[var(--lp-card)]`}
                  >
                    {FORMATS.map((format) => (
                      <option key={format.id} value={format.id} className="text-black">
                        {format.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={LABEL}>
                  Nombre
                  <input inputMode="numeric" value={line.count} onChange={(event) => change(line.id, { count: event.target.value })} className={FIELD} />
                </label>
                <label className={LABEL}>
                  Poids d&apos;une palette (kg)
                  <input inputMode="decimal" value={line.weight} onChange={(event) => change(line.id, { weight: event.target.value })} className={FIELD} />
                </label>
                {line.format === "custom" ? (
                  <>
                    <label className={LABEL}>
                      Longueur (cm)
                      <input inputMode="decimal" value={line.length} onChange={(event) => change(line.id, { length: event.target.value })} className={FIELD} />
                    </label>
                    <label className={LABEL}>
                      Largeur (cm)
                      <input inputMode="decimal" value={line.width} onChange={(event) => change(line.id, { width: event.target.value })} className={FIELD} />
                    </label>
                  </>
                ) : null}
              </div>
              {read.tooBig ? (
                <p role="alert" className="m-0 text-[13px] text-[var(--lp-text)]">
                  Cette palette ne tient pas dans un camion de 2,4 m de large : décrivez-la dans une demande.
                </p>
              ) : null}
              <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <label className="flex min-h-9 items-center gap-2 text-[14px] text-[var(--lp-text)]">
                  <input
                    type="checkbox"
                    checked={line.stackable}
                    onChange={(event) => change(line.id, { stackable: event.target.checked })}
                    className="size-5"
                  />
                  Gerbable (une autre peut être posée dessus)
                </label>
                {lines.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Supprimer la ligne ${number}`}
                    onClick={() => setLines((all) => all.filter((other) => other.id !== line.id))}
                    className="h-9 px-2 text-[14px] text-[var(--lp-muted)] underline underline-offset-2"
                  >
                    Supprimer
                  </button>
                ) : null}
              </div>
            </fieldset>
          );
        })}
      </div>

      {lines.length < MAX_LINES ? (
        <button
          type="button"
          onClick={() => setLines((all) => [...all, { ...emptyLine("standard"), id: Math.max(...all.map((l) => l.id)) + 1 }])}
          className={`${LP_BTN_GHOST} h-10 self-start px-4 text-[14px]`}
        >
          Ajouter un autre format
        </button>
      ) : (
        <p className="m-0 text-[14px] text-[var(--lp-muted)]">
          L&apos;outil gratuit s&apos;arrête à {MAX_LINES} formats. Pour un chargement plus varié, décrivez-le dans une demande.
        </p>
      )}

      <div className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <div role="status" aria-live="polite" className="flex flex-col gap-1">
          <strong className="text-[18px] text-[var(--lp-text)] sm:text-[22px]">
            {sum.metres > 0 ? `${formatNumber(sum.metres)} mètre${sum.metres >= 2 ? "s" : ""} plancher` : "Indiquez vos palettes pour voir le résultat"}
          </strong>
          {sum.metres > 0 ? (
            <>
              <span className="text-[13px] text-[var(--lp-muted)] sm:text-[14px]">
                {sum.share <= 1
                  ? `Soit ${formatNumber(sum.share * 100, 0)} % de la longueur d'une semi-remorque de ${formatNumber(TRAILER_LENGTH)} m.`
                  : `C'est plus qu'une semi-remorque de ${formatNumber(TRAILER_LENGTH)} m : il faudra plusieurs camions.`}
              </span>
              <span className="text-[13px] text-[var(--lp-muted)] sm:text-[14px]">
                {sum.missingWeight
                  ? "Ajoutez le poids de chaque palette : il compte autant que la place."
                  : sum.volumetric === null
                    ? `Poids réel : ${formatNumber(sum.weight, 0)} kg. Pour une palette gerbable, DSV compare ce poids à ${DSV_KG_PER_M3} kg par m³.`
                    : `Poids réel : ${formatNumber(sum.weight, 0)} kg. Poids volumétrique avec la règle de DSV (${formatNumber(DSV_KG_PER_METRE)} kg par mètre) : ${formatNumber(sum.volumetric, 0)} kg.`}
              </span>
            </>
          ) : null}
        </div>
        <Link href={requestHref(lines)} className={`${LP_BTN_PRIMARY} self-start px-5 py-2.5 text-[14px] sm:text-[15px]`}>
          Recevoir des offres
        </Link>
      </div>
    </section>
  );
}
