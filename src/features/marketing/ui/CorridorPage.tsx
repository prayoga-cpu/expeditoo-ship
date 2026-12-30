import Link from "next/link";
import { LP_BODY, LP_BTN_PRIMARY, LP_CARD, LP_CONTAINER, LP_H3 } from "./styles";
import { MarketingPageShell } from "./MarketingPageShell";
import { ARTICLES } from "@/content/blog";
import { articlePath } from "@/lib/blog";
import { corridorPath, euros, plural, postHref, routeLabel, townLabel } from "../corridor-copy";
import { titleAsSentence, townAsName } from "../display-text";
import type { CorridorDetail, CorridorSummary } from "@/server/dto/corridors.dto";

/**
 * A route page (docs/specs/corridor_pages_spec.md §1). A server component:
 * French only, every figure from the service, every block silent when there is
 * nothing to say. The shell is the marketing frame the other public pages use.
 */
const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);

function window(from: string, until: string) {
  const a = new Date(from);
  const b = new Date(until);
  return dayKey(a) === dayKey(b) ? `le ${DAY.format(a)}` : `du ${DAY.format(a)} au ${DAY.format(b)}`;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className={`${LP_CARD} gap-1.5`}>
      <span className="text-[28px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{value}</span>
      <span className="text-[13px] text-[var(--lp-muted)]">{label}</span>
    </div>
  );
}

function LatestRequests({ items }: { items: CorridorDetail["latest"] }) {
  return (
    <section className="flex flex-col gap-5" aria-labelledby="latest">
      <h2 id="latest" className={LP_H3}>
        Demandes ouvertes en ce moment
      </h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
        {items.map((item, index) => (
          <li key={index} className={`${LP_CARD} gap-2`}>
            <span className="text-[15px] font-medium">{titleAsSentence(item.title, "fr")}</span>
            <span className="text-[13px] text-[var(--lp-muted)]">
              {townAsName(item.pickupCity, "fr")} → {townAsName(item.dropoffCity, "fr")}
            </span>
            <span className="text-[13px] text-[var(--lp-muted)]">
              Retrait {window(item.pickupFrom, item.pickupUntil)}
              {item.jobKind === "items" ? ` · ${item.weightKg} kg` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The guides every route page points to: measuring, comparing, and what makes the price. */
const GUIDE_SLUGS = ["mesurer-et-peser-un-objet-a-transporter", "comparer-les-offres-de-transport", "prix-du-transport-d-un-meuble"] as const;

const STEPS = [
  ["Vous décrivez", "Ce que vous transportez, d'où à où, et à quelle date. Publier est gratuit."],
  ["Les transporteurs répondent", "Ils envoient leur prix, leurs créneaux et leur véhicule. Vous comparez et vous choisissez : le prix le plus bas n'est jamais retenu automatiquement."],
  ["Vous payez en acceptant", "Le prix de l'offre et les frais de service sont affichés avant le paiement. Rien n'est débité avant."],
] as const;

export function CorridorPage({ corridor }: { corridor: CorridorDetail }) {
  const route = routeLabel(corridor);
  const reverse: CorridorSummary | null = corridor.reverse;

  return (
    <MarketingPageShell
      eyebrow="TRAJET"
      title={`Transport ${route}`}
      intro={`Ce que des clients ont demandé à faire transporter de ${townLabel(corridor.from)} à ${townLabel(corridor.to)} sur EXPEDITOP, et comment obtenir des offres de transporteurs.`}
    >
      <div className={`${LP_CONTAINER} flex flex-col gap-14 pb-4`}>
        <nav aria-label="Fil d'Ariane" className="-mt-4 text-[13px] text-[var(--lp-muted)]">
          <Link href="/">Accueil</Link> › <Link href="/transport">Trajets</Link> › <span>{route}</span>
        </nav>

        <section className="flex flex-col gap-5" aria-labelledby="figures">
          <h2 id="figures" className={LP_H3}>
            Ce trajet en chiffres
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat value={String(corridor.requests)} label="demandes publiées ces 12 derniers mois" />
            <Stat value={String(corridor.openNow)} label={corridor.openNow > 1 ? "demandes ouvertes aux offres" : "demande ouverte aux offres"} />
            {corridor.budget ? (
              <Stat
                value={euros(corridor.budget.median)}
                label={`budget médian, de ${euros(corridor.budget.min)} à ${euros(corridor.budget.max)}`}
              />
            ) : null}
            {corridor.carriers ? (
              <Stat
                value={String(corridor.carriers)}
                label={`${plural(corridor.carriers, "transporteur vérifié déclare", "transporteurs vérifiés déclarent")} ce trajet`}
              />
            ) : null}
          </div>
          <p className={`${LP_BODY} max-w-[720px] text-[13px]`}>
            Le budget est celui que le client avait en tête en publiant, pas un prix constaté : chaque transporteur
            fixe le sien dans son offre.
          </p>
        </section>

        {corridor.latest.length > 0 ? <LatestRequests items={corridor.latest} /> : null}

        <section className="flex flex-col gap-5" aria-labelledby="how">
          <h2 id="how" className={LP_H3}>
            Comment ça marche sur {route}
          </h2>
          <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
            {STEPS.map(([title, body], index) => (
              <li key={title} className={`${LP_CARD} gap-2`}>
                <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--lp-dim)]">0{index + 1}</span>
                <h3 className="m-0 text-[16px] font-semibold">{title}</h3>
                <p className={`${LP_BODY} m-0 text-[14px]`}>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-wrap items-center gap-4">
          <Link href={postHref(corridor)} className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
            Publier ma demande {route}
          </Link>
          <Link href="/verification" className="text-[15px] text-[var(--lp-muted)]">
            Comment les transporteurs sont vérifiés
          </Link>
        </section>

        <section aria-labelledby="guides" className="flex flex-col gap-3">
          <h2 id="guides" className={LP_H3}>
            À lire avant de publier
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[15px]">
            {GUIDE_SLUGS.map((slug) => (
              <li key={slug}>
                <Link href={articlePath(slug)} className="text-[var(--lp-bluelink)] underline underline-offset-2">
                  {ARTICLES.find((a) => a.slug === slug)!.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-[var(--lp-muted)]" aria-label="Autres trajets">
          {reverse ? <Link href={corridorPath(reverse.slug)}>Sens inverse : {routeLabel(reverse)}</Link> : null}
          <Link href="/transport">Tous les trajets</Link>
        </section>
      </div>
    </MarketingPageShell>
  );
}
