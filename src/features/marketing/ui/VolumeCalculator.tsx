"use client";

import { useState } from "react";
import Link from "next/link";
import {
  EXAMPLES,
  MAX_QUANTITY,
  ROOMS,
  dimensions,
  formatVolume,
  inventoryText,
  objectsVolume,
  quantity,
  requestHref,
  vehicleFor,
  volumeToPlan,
  type ItemId,
  type Quantities,
  type VolumeItem,
} from "@/content/moving-volume";
import { LP_BTN_GHOST, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/**
 * The calculator itself (docs/specs/moving_volume_spec.md §3). French only,
 * like the guides: its words are content, not interface strings.
 */
const STEP_BTN =
  "flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--lp-line2)] text-[18px] leading-none text-[var(--lp-text)] transition-colors hover:bg-[var(--lp-chip)] disabled:opacity-40";

function ItemRow({ item, value, onChange }: { item: VolumeItem; value: number; onChange: (n: number) => void }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <label htmlFor={`v-${item.id}`} className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-[var(--lp-text)] sm:text-[15px]">{item.label}</span>
        <span className="block text-[12px] text-[var(--lp-muted)]">{dimensions(item)}</span>
      </label>
      <div className="flex items-center gap-1.5">
        <button type="button" className={STEP_BTN} aria-label={`Retirer : ${item.label}`} disabled={value === 0} onClick={() => onChange(value - 1)}>
          −
        </button>
        <input
          id={`v-${item.id}`}
          type="text"
          inputMode="numeric"
          value={String(value)}
          onChange={(event) => onChange(quantity(event.target.value))}
          onFocus={(event) => event.target.select()}
          className="h-9 w-12 rounded-lg border border-[var(--lp-line2)] bg-transparent text-center text-[16px] text-[var(--lp-text)]"
        />
        <button type="button" className={STEP_BTN} aria-label={`Ajouter : ${item.label}`} disabled={value >= MAX_QUANTITY} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </li>
  );
}

export function VolumeCalculator() {
  const [quantities, setQuantities] = useState<Quantities>({});
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");

  const volume = volumeToPlan(quantities);
  const vehicle = vehicleFor(volume);

  function update(next: Quantities) {
    setQuantities(next);
    setCopied("idle");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(inventoryText(quantities));
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <section aria-labelledby="calculateur" className="flex flex-col gap-4">
      <h2 id="calculateur" className={LP_H3}>
        Votre volume, objet par objet
      </h2>

      <div className="flex flex-col gap-2">
        <p className="m-0 text-[14px] text-[var(--lp-muted)]">Partez d&apos;un exemple, puis corrigez les quantités :</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button key={example.id} type="button" className={`${LP_BTN_GHOST} h-9 px-3.5 text-[14px]`} onClick={() => update({ ...example.quantities })}>
              {example.label}
            </button>
          ))}
          <button type="button" className="h-9 px-2 text-[14px] text-[var(--lp-muted)] underline underline-offset-2" onClick={() => update({})}>
            Tout effacer
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
        {ROOMS.map((room) => (
          <fieldset key={room.id} className={`${LP_CARD} m-0 min-w-0 max-sm:p-3`}>
            <legend className="float-left mb-1 w-full p-0 text-[15px] font-semibold text-[var(--lp-text)] sm:text-[16px]">{room.label}</legend>
            <ul className="clear-both m-0 flex list-none flex-col divide-y divide-[var(--lp-line)] p-0">
              {room.items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  value={quantities[item.id as ItemId] ?? 0}
                  onChange={(n) => update({ ...quantities, [item.id]: quantity(n) })}
                />
              ))}
            </ul>
          </fieldset>
        ))}
      </div>

      {/* Stays in sight while the quantities change. */}
      <div className={`${LP_CARD} sticky bottom-3 z-10 gap-3 shadow-lg max-sm:p-3`}>
        <div role="status" aria-live="polite" className="flex flex-col gap-0.5">
          <strong className="text-[18px] text-[var(--lp-text)] sm:text-[22px]">
            {volume > 0 ? `À prévoir : environ ${formatVolume(volume)}` : "Ajoutez vos objets pour voir le volume"}
          </strong>
          {volume > 0 ? (
            <span className="text-[13px] text-[var(--lp-muted)] sm:text-[14px]">
              {formatVolume(objectsVolume(quantities))} d&apos;objets, plus 15 % pour les vides.{" "}
              {vehicle ? `Cela correspond à ${vehicle}.` : "Au-delà de 20 m³ : plusieurs voyages ou un camion plus grand."}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href={requestHref(quantities)} className={`${LP_BTN_PRIMARY} px-5 py-2.5 text-[14px] sm:text-[15px]`}>
            Recevoir des offres
          </Link>
          {volume > 0 ? (
            <button type="button" onClick={copy} className={`${LP_BTN_GHOST} px-4 py-2.5 text-[14px]`}>
              {copied === "done" ? "Liste copiée" : copied === "failed" ? "Copie impossible" : "Copier ma liste"}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
