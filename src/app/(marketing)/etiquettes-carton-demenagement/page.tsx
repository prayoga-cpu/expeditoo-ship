import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_PATH, PAGE_TITLE } from "@/content/box-labels";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { LabelMaker } from "@/features/marketing/ui/LabelMaker";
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

export default function BoxLabelsPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Étiquettes de cartons", path: PAGE_PATH },
          ]),
          faqPageLd(FAQ),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Générateur d'étiquettes de déménagement",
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
        eyebrow="OUTIL GRATUIT"
        title="Étiquettes de cartons de déménagement à imprimer"
        intro="Une couleur par pièce, des cartons numérotés et un bandeau « fragile » où il faut. Imprimez sur des feuilles A4, sans compte ni e-mail."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>

          <LabelMaker />
          <ToolLimits rows={LIMITS} href="/create?type=moving" />

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Une méthode simple pour ne rien perdre</h2>
            <ol className={`${LP_BODY} m-0 flex list-decimal flex-col gap-2 pl-5`}>
              <li>Choisissez la pièce d&apos;arrivée, pas celle de départ : c&apos;est là que le carton doit aller.</li>
              <li>Fermez le carton, puis collez l&apos;étiquette sur un petit côté.</li>
              <li>Écrivez deux ou trois mots de contenu, et reportez le numéro dans votre inventaire.</li>
              <li>Collez une feuille de la même couleur sur la porte de chaque pièce du nouveau logement.</li>
              <li>À l&apos;arrivée, pointez les numéros : vous saurez tout de suite s&apos;il en manque un.</li>
            </ol>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Combien de cartons prévoir ?</h2>
            <p className={LP_BODY}>
              Cela dépend surtout des livres, de la vaisselle et de la cave. Notre{" "}
              <Link href="/calcul-volume-demenagement" className={LINK}>
                calculateur de volume
              </Link>{" "}
              part de quatre logements d&apos;exemple, avec leur nombre de cartons, que vous corrigez. L&apos;
              <Link href="/inventaire-demenagement" className={LINK}>
                inventaire gratuit
              </Link>{" "}
              garde ensuite la liste, et la{" "}
              <Link href="/blog/checklist-demenagement" className={LINK}>
                checklist
              </Link>{" "}
              dit quoi faire chaque semaine.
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
