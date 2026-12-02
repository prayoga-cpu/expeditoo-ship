import Link from "next/link";
import { LP_BODY, LP_BTN_PRIMARY, LP_CARD, LP_CONTAINER, LP_H3 } from "./styles";
import { MarketingPageShell } from "./MarketingPageShell";
import { corridorPath, groupByDeparture, plural, routeLabel, townLabel } from "../corridor-copy";
import type { CorridorSummary } from "@/server/dto/corridors.dto";

/** `/transport` — every route with real demand, by departure town (spec §1). */
export function CorridorHub({ corridors }: { corridors: CorridorSummary[] }) {
  const groups = groupByDeparture(corridors);

  return (
    <MarketingPageShell
      eyebrow="TRAJETS"
      title="Transport d'objets et de meubles, trajet par trajet"
      intro="Les trajets sur lesquels des clients ont déjà publié des demandes sur EXPEDITOP : le nombre de demandes, le budget habituel et les transporteurs qui font la route."
    >
      <div className={`${LP_CONTAINER} flex flex-col gap-14 pb-4`}>
        {groups.length === 0 ? (
          <section className={`${LP_CARD} max-w-[720px] gap-3`}>
            <h2 className={LP_H3}>Aucun trajet n'est encore listé</h2>
            <p className={`${LP_BODY} m-0`}>
              Un trajet apparaît ici dès que plusieurs clients y ont publié une demande. Publiez la vôtre : c'est
              gratuit, et vous ne payez qu'en acceptant une offre.
            </p>
            <Link href="/create" className={`${LP_BTN_PRIMARY} self-start px-7 py-3.5 text-[15px]`}>
              Publier une demande
            </Link>
          </section>
        ) : (
          groups.map((group) => (
            <section key={townLabel(group.from)} className="flex flex-col gap-4" aria-label={`Départs de ${townLabel(group.from)}`}>
              <h2 className={LP_H3}>Depuis {townLabel(group.from)}</h2>
              <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {group.corridors.map((c) => (
                  <li key={c.slug}>
                    <Link href={corridorPath(c.slug)} className={`${LP_CARD} h-full gap-1.5 hover:border-[var(--lp-dim)]`}>
                      <span className="text-[15px] font-medium">{routeLabel(c)}</span>
                      <span className="text-[13px] text-[var(--lp-muted)]">
                        {plural(c.requests, "demande", "demandes")}
                        {c.openNow > 0 ? ` · ${c.openNow} ouverte${c.openNow > 1 ? "s" : ""}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        <section className="flex flex-wrap items-center gap-4">
          <Link href="/create" className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
            Publier une demande
          </Link>
          <Link href="/verification" className="text-[15px] text-[var(--lp-muted)]">
            Comment les transporteurs sont vérifiés
          </Link>
        </section>
      </div>
    </MarketingPageShell>
  );
}
