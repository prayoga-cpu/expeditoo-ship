import Link from "next/link";
import { LP_BODY, LP_BTN_PRIMARY, LP_CARD, LP_H3 } from "./styles";

/**
 * Where a free tool stops, and what a request adds (docs/specs/free_tools_spec.md
 * §1). Every « next » is something the product does today.
 */
export function ToolLimits({ rows, href }: { rows: readonly { stops: string; next: string }[]; href: string }) {
  return (
    <section aria-labelledby="limites" className={`${LP_CARD} max-w-[760px] gap-3 max-sm:p-3`}>
      <h2 id="limites" className={LP_H3}>
        Ce que cet outil gratuit ne fait pas
      </h2>
      <ul className="m-0 flex list-none flex-col divide-y divide-[var(--lp-line)] p-0">
        {rows.map((row) => (
          <li key={row.stops} className="grid gap-1 py-2.5 sm:grid-cols-2 sm:gap-6">
            <span className="text-[14px] text-[var(--lp-muted)]">{row.stops}</span>
            <span className="text-[14px] font-medium text-[var(--lp-text)]">{row.next}</span>
          </li>
        ))}
      </ul>
      <p className={LP_BODY}>Publier une demande est gratuit. Vous ne payez qu&apos;en acceptant une offre.</p>
      <Link href={href} className={`${LP_BTN_PRIMARY} self-start px-7 py-3.5 text-[15px]`}>
        Recevoir des offres
      </Link>
    </section>
  );
}
