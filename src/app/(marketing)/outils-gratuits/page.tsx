import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { HUB_DESCRIPTION, HUB_PATH, HUB_TITLE, TOOLS } from "@/content/free-tools";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { LP_BODY, LP_BTN_PRIMARY, LP_CARD, LP_CONTAINER, LP_H3 } from "@/features/marketing/ui/styles";
import { OG_BASE, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd } from "@/lib/seo/structured-data";

/** docs/specs/free_tools_spec.md §6. French only, like the guides. */
export const metadata: Metadata = {
  title: HUB_TITLE,
  description: HUB_DESCRIPTION,
  alternates: { canonical: HUB_PATH },
  openGraph: { ...OG_BASE, title: HUB_TITLE, description: HUB_DESCRIPTION, url: absoluteUrl(HUB_PATH) },
};

export default function FreeToolsPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Outils gratuits", path: HUB_PATH },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: HUB_TITLE,
            itemListElement: TOOLS.map((tool, i) => ({ "@type": "ListItem", position: i + 1, name: tool.name, url: absoluteUrl(tool.href) })),
          },
        ]}
      />
      <MarketingPageShell
        eyebrow="OUTILS GRATUITS"
        title="Outils gratuits pour préparer un transport"
        intro="Cinq outils qui font chacun une seule chose. Sans compte, sans e-mail, et rien de ce que vous tapez n'est envoyé."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>
          <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4">
            {TOOLS.map((tool) => (
              <li key={tool.href} className={`${LP_CARD} relative gap-1.5 max-sm:p-3`}>
                <span className="text-[12px] text-[var(--lp-muted)] sm:text-[13px]">{tool.when}</span>
                <h2 className="m-0 text-[16px] font-semibold sm:text-[18px]">
                  <Link href={tool.href} className="text-[var(--lp-text)] after:absolute after:inset-0">
                    {tool.name}
                  </Link>
                </h2>
                <p className="m-0 text-[14px] leading-normal text-[var(--lp-muted)]">{tool.use}</p>
              </li>
            ))}
          </ul>
          <section className={`${LP_CARD} max-w-[760px] items-start gap-3 max-sm:p-3`}>
            <h2 className={LP_H3}>Et pour le transport lui-même ?</h2>
            <p className={LP_BODY}>
              Un outil prépare, il ne transporte pas. Décrivez votre envoi : des transporteurs vérifiés vous envoient leur prix. Publier est
              gratuit, vous ne payez qu&apos;en acceptant une offre.
            </p>
            <Link href="/create" className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
              Recevoir des offres
            </Link>
          </section>
        </div>
      </MarketingPageShell>
    </>
  );
}
