"use client";

import { useState } from "react";
import Link from "next/link";
import { EXAMPLE, MAX_LABELS, PER_PAGE, ROOMS, fragileHtml, labels, labelsHtml, whole, type Counts, type Row, type RoomId } from "@/content/box-labels";
import { XLSX_PATH } from "@/content/moving-inventory";
import { printHtml } from "./print-html";
import { LP_BTN_GHOST, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/** The label maker (docs/specs/free_tools_spec.md §5). Nothing typed here is sent or stored. */
const FIELD =
  "h-10 rounded-lg border border-[var(--lp-line2)] bg-transparent px-2.5 text-[16px] text-[var(--lp-text)]";

export function LabelMaker() {
  const [counts, setCounts] = useState<Counts>(EXAMPLE);
  const [name, setName] = useState("");
  const { total, list } = labels(counts);
  const pages = Math.ceil(list.length / PER_PAGE);

  const change = (id: RoomId, next: Partial<Row>) =>
    setCounts((all) => ({ ...all, [id]: { ...(all[id] ?? { boxes: 0, fragile: 0 }), ...next } }));

  return (
    <section aria-labelledby="etiquettes" className="flex flex-col gap-4">
      <h2 id="etiquettes" className={LP_H3}>
        Vos étiquettes
      </h2>
      <div className={`${LP_CARD} gap-2 max-sm:p-3`}>
        <div aria-hidden="true" className="grid grid-cols-[1fr_76px_76px] gap-3 text-[12px] text-[var(--lp-muted)] sm:text-[13px]">
          <span>Pièce</span>
          <span>Cartons</span>
          <span>Fragiles</span>
        </div>
        {ROOMS.map((room) => {
          const row = counts[room.id] ?? { boxes: 0, fragile: 0 };
          return (
            <div key={room.id} className="grid grid-cols-[1fr_76px_76px] items-center gap-3">
              <span className="flex items-center gap-2 text-[14px] font-medium text-[var(--lp-text)]">
                <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-[var(--lp-line2)]" style={{ background: room.colour }} />
                {room.label}
              </span>
              {(["boxes", "fragile"] as const).map((key) => (
                <input
                  key={key}
                  inputMode="numeric"
                  aria-label={`${room.label} : ${key === "boxes" ? "cartons" : "cartons fragiles"}`}
                  value={String(row[key])}
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => change(room.id, { [key]: whole(event.target.value) })}
                  className={`${FIELD} w-full min-w-0 text-center`}
                />
              ))}
            </div>
          );
        })}
        <label className="mt-2 flex flex-col gap-1 text-[12px] text-[var(--lp-muted)] sm:text-[13px]">
          Nom ou téléphone sur l&apos;étiquette (facultatif)
          <input value={name} maxLength={50} onChange={(event) => setName(event.target.value)} className={`${FIELD} w-full max-w-[420px]`} />
        </label>
      </div>

      {total > MAX_LABELS ? (
        <p role="alert" className="m-0 text-[14px] text-[var(--lp-text)]">
          L&apos;outil gratuit imprime les {MAX_LABELS} premières étiquettes sur {total}. Faites le reste en plusieurs fois, et gardez la liste dans{" "}
          <a href={XLSX_PATH} download className="text-[var(--lp-bluelink)] underline underline-offset-2">
            l&apos;inventaire Excel gratuit
          </a>
          .
        </p>
      ) : null}

      <div className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <p role="status" className="m-0 text-[18px] font-semibold text-[var(--lp-text)] sm:text-[22px]">
          {list.length ? `${list.length} étiquette${list.length > 1 ? "s" : ""} sur ${pages} page${pages > 1 ? "s" : ""} A4` : "Indiquez le nombre de cartons par pièce"}
        </p>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            type="button"
            disabled={!list.length}
            onClick={() => printHtml(labelsHtml(list, total, name.trim()))}
            className={`${LP_BTN_PRIMARY} px-5 py-2.5 text-[14px] disabled:opacity-50 sm:text-[15px]`}
          >
            Imprimer mes étiquettes
          </button>
          <button type="button" onClick={() => printHtml(fragileHtml())} className={`${LP_BTN_GHOST} px-4 py-2.5 text-[14px]`}>
            Imprimer 4 grandes étiquettes « fragile »
          </button>
        </div>
        <p className="m-0 text-[13px] text-[var(--lp-muted)]">
          Sans imprimante, choisissez « Enregistrer au format PDF ». Les cartons sont prêts ?{" "}
          <Link href="/create?type=moving" className="text-[var(--lp-bluelink)] underline underline-offset-2">
            Recevez des offres de transport
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
