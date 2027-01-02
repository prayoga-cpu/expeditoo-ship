"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  FILE_LINES,
  MAX_LINES,
  PDF_PATH,
  ROOMS,
  SUGGESTIONS,
  XLSX_PATH,
  count,
  formatMoney,
  inventoryText,
  money,
  requestHref,
  summary,
  type Entry,
  type Room,
} from "@/content/moving-inventory";
import { LP_BTN_GHOST, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/** The online inventory (docs/specs/free_tools_spec.md §3). Nothing typed here is sent or stored. */
const FIELD =
  "h-10 w-full min-w-0 rounded-lg border border-[var(--lp-line2)] bg-transparent px-2.5 text-[16px] text-[var(--lp-text)]";
const LABEL = "flex min-w-0 flex-col gap-1 text-[12px] text-[var(--lp-muted)] sm:text-[13px]";

export function InventoryTool() {
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [room, setRoom] = useState<Room>("Salon");
  const [label, setLabel] = useState("");
  const [howMany, setHowMany] = useState("1");
  const [value, setValue] = useState("");
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");

  const full = entries.length >= MAX_LINES;
  const sum = summary(entries);

  function add(entry: Omit<Entry, "id">) {
    setEntries((all) => (all.length >= MAX_LINES ? all : [...all, { ...entry, id: Math.max(0, ...all.map((e) => e.id)) + 1 }]));
    setCopied("idle");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = label.trim();
    if (!name || full) return;
    add({ room, label: name, count: count(howMany), value: money(value) });
    setLabel("");
    setHowMany("1");
    setValue("");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(inventoryText(entries));
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <section aria-labelledby="inventaire" className="flex flex-col gap-4">
      <h2 id="inventaire" className={LP_H3}>
        Votre inventaire en ligne
      </h2>
      <form onSubmit={submit} className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_2fr_0.7fr_1fr_auto] sm:items-end">
          <label className={LABEL}>
            Pièce
            <select value={room} onChange={(event) => setRoom(event.target.value as Room)} className={`${FIELD} bg-[var(--lp-card)]`}>
              {ROOMS.map((name) => (
                <option key={name} value={name} className="text-black">
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            Objet
            <input value={label} maxLength={80} onChange={(event) => setLabel(event.target.value)} className={FIELD} />
          </label>
          <label className={LABEL}>
            Quantité
            <input inputMode="numeric" value={howMany} onChange={(event) => setHowMany(event.target.value)} className={FIELD} />
          </label>
          <label className={LABEL}>
            Valeur d&apos;un seul (€)
            <input inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} className={FIELD} />
          </label>
          <button type="submit" disabled={full} className={`${LP_BTN_GHOST} col-span-2 h-10 px-4 text-[14px] disabled:opacity-50 sm:col-span-1`}>
            Ajouter
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={full}
              onClick={() => add({ ...item, count: 1, value: null })}
              className="h-9 rounded-lg border border-[var(--lp-line2)] px-3 text-[13px] text-[var(--lp-text)] hover:bg-[var(--lp-chip)] disabled:opacity-50"
            >
              + {item.label}
            </button>
          ))}
        </div>
      </form>

      {full ? (
        <p role="alert" className="m-0 text-[14px] text-[var(--lp-text)]">
          La liste en ligne s&apos;arrête à {MAX_LINES} lignes. Continuez dans le{" "}
          <a href={XLSX_PATH} download className="text-[var(--lp-bluelink)] underline underline-offset-2">
            fichier Excel gratuit de {FILE_LINES} lignes
          </a>
          .
        </p>
      ) : null}

      {entries.length ? (
        <ul aria-label="Objets ajoutés" className={`${LP_CARD} m-0 list-none gap-0 divide-y divide-[var(--lp-line)] py-1 max-sm:px-3`}>
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 py-1.5">
              <span className="min-w-0 flex-1 text-[14px] text-[var(--lp-text)] [overflow-wrap:anywhere]">
                {entry.count} × {entry.label}
                <span className="block text-[12px] text-[var(--lp-muted)]">
                  {entry.room}
                  {entry.value === null ? "" : ` · ${formatMoney(entry.value * entry.count)}`}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Supprimer : ${entry.label}`}
                onClick={() => {
                  setEntries((all) => all.filter((other) => other.id !== entry.id));
                  setCopied("idle");
                }}
                className="h-9 px-2 text-[13px] text-[var(--lp-muted)] underline underline-offset-2"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <div role="status" aria-live="polite" className="flex flex-col gap-0.5">
          <strong className="text-[18px] text-[var(--lp-text)] sm:text-[22px]">
            {entries.length
              ? `${sum.objects} objet${sum.objects > 1 ? "s" : ""}${sum.value > 0 ? ` · ${formatMoney(sum.value)}` : ""}`
              : "Ajoutez vos objets, un par un ou avec les boutons"}
          </strong>
          {sum.withoutValue > 0 ? (
            <span className="text-[13px] text-[var(--lp-muted)]">
              {sum.withoutValue} ligne{sum.withoutValue > 1 ? "s" : ""} sans valeur estimée.
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href={requestHref(entries)} className={`${LP_BTN_PRIMARY} px-5 py-2.5 text-[14px] sm:text-[15px]`}>
            Recevoir des offres
          </Link>
          {entries.length ? (
            <button type="button" onClick={copy} className={`${LP_BTN_GHOST} px-4 py-2.5 text-[14px]`}>
              {copied === "done" ? "Liste copiée" : copied === "failed" ? "Copie impossible" : "Copier ma liste"}
            </button>
          ) : null}
        </div>
      </div>

      <div className={`${LP_CARD} gap-3 max-sm:p-3`}>
        <h3 className="m-0 text-[16px] font-semibold">Ou prenez le modèle, sans compte ni e-mail</h3>
        <p className="m-0 text-[14px] text-[var(--lp-muted)]">
          Excel : {FILE_LINES} lignes, total par pièce. PDF : une feuille à imprimer autant de fois que nécessaire.
        </p>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <a href={XLSX_PATH} download className={`${LP_BTN_GHOST} px-4 py-2.5 text-[14px]`}>
            Télécharger l&apos;Excel
          </a>
          <a href={PDF_PATH} download className={`${LP_BTN_GHOST} px-4 py-2.5 text-[14px]`}>
            Télécharger le PDF
          </a>
        </div>
      </div>
    </section>
  );
}
