import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { ENTRY_SOURCE, EXIT_SOURCE, FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_PATH, PAGE_TITLE } from "@/content/moving-inventory";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { InventoryTool } from "@/features/marketing/ui/InventoryTool";
import { ToolLimits } from "@/features/marketing/ui/ToolLimits";
import { LP_BODY, LP_CONTAINER, LP_H3 } from "@/features/marketing/ui/styles";
import { OG_BASE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd, faqPageLd } from "@/lib/seo/structured-data";

/** docs/specs/free_tools_spec.md. French only, like the guides. */
export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: { ...OG_BASE, title: PAGE_TITLE, description: PAGE_DESCRIPTION, url: absoluteUrl(PAGE_PATH) },
};

const LINK = "text-[var(--lp-bluelink)] underline underline-offset-2";

export default function MovingInventoryPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Inventaire de déménagement", path: PAGE_PATH },
          ]),
          faqPageLd(FAQ),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Inventaire de déménagement en ligne",
            url: absoluteUrl(PAGE_PATH),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Web",
            inLanguage: "fr-FR",
            isAccessibleForFree: true,
            provider: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
          },
        ]}
      />
      <MarketingPageShell
        eyebrow="OUTIL ET MODÈLE GRATUITS"
        title="Faire l'inventaire de votre déménagement"
        intro="Listez vos objets en ligne, ou prenez le modèle Excel ou PDF. Ce que vous tapez ici reste sur votre écran : rien n'est envoyé."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>

          <InventoryTool />
          <ToolLimits rows={LIMITS} href="/create?type=moving" />

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Comment faire un inventaire utile</h2>
            <ol className={`${LP_BODY} m-0 flex list-decimal flex-col gap-2 pl-5`}>
              <li>Avancez pièce par pièce, sans oublier la cave, le balcon et le garage.</li>
              <li>Écrivez une ligne par meuble, et une ligne par carton numéroté avec ce qu&apos;il contient.</li>
              <li>Notez l&apos;état avant le départ : une rayure déjà là évite une discussion à l&apos;arrivée.</li>
              <li>Ajoutez une valeur estimée aux objets qui comptent, et prenez-les en photo.</li>
              <li>À l&apos;arrivée, cochez chaque ligne avant de signer quoi que ce soit.</li>
            </ol>
            <p className={LP_BODY}>
              Il vous manque le volume ? Le{" "}
              <Link href="/calcul-volume-demenagement" className={LINK}>
                calculateur en m³
              </Link>{" "}
              l&apos;additionne meuble par meuble. Imprimez aussi les{" "}
              <Link href="/etiquettes-carton-demenagement" className={LINK}>
                étiquettes numérotées
              </Link>{" "}
              pour vos cartons. Pour les dates, suivez la{" "}
              <Link href="/blog/checklist-demenagement" className={LINK}>
                checklist semaine par semaine
              </Link>
              .
            </p>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Déménagement international : ce que la douane demande</h2>
            <p className={LP_BODY}>
              <strong>Vous arrivez en France depuis un pays hors de l&apos;Union européenne.</strong> Il faut un inventaire détaillé de vos
              biens, avec leur valeur estimée, daté et signé, en deux exemplaires. Si vous déménagez en plusieurs fois, la liste complète se
              présente au premier voyage. Source :{" "}
              <a href={ENTRY_SOURCE} className={LINK} rel="noopener" target="_blank">
                Service-Public
              </a>
              .
            </p>
            <p className={LP_BODY}>
              <strong>Vous quittez la France pour un pays hors de l&apos;Union européenne.</strong> La douane française demande aussi deux
              exemplaires d&apos;un inventaire détaillé et chiffré : daté, signé, avec des pages numérotées. Elle le vise page par page. Source :{" "}
              <a href={EXIT_SOURCE} className={LINK} rel="noopener" target="_blank">
                Douane française
              </a>
              .
            </p>
            <p className={LP_BODY}>
              Le pays d&apos;arrivée a ses propres règles : vérifiez-les avant le départ. Le modèle PDF prévoit la date, la signature, la valeur et
              le numéro de page.
            </p>
          </section>

          <section className="flex max-w-[760px] flex-col gap-4">
            <h2 className={LP_H3}>Questions fréquentes</h2>
            {FAQ.map((item) => (
              <div key={item.question} className="flex flex-col gap-1.5">
                <h3 className="m-0 text-[16px] font-semibold">{item.question}</h3>
                <p className={LP_BODY}>{item.answer}</p>
              </div>
            ))}
          </section>
        </div>
      </MarketingPageShell>
    </>
  );
}
