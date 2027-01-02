import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { COUNTS, DSV_SOURCE, FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_PATH, PAGE_TITLE, TRAILER_ROWS, formatNumber, palletMetres } from "@/content/loading-metres";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { PalletCalculator } from "@/features/marketing/ui/PalletCalculator";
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
const TABLE_BOX = "overflow-x-auto rounded-[16px] border border-[var(--lp-line)]";
const CELL = "px-3 py-2 text-left align-top text-[13px] sm:text-[14px]";

export default function LoadingMetresPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Calcul du mètre plancher", path: PAGE_PATH },
          ]),
          faqPageLd(FAQ),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Calculateur de mètre plancher",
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
        eyebrow="CALCULATEUR GRATUIT"
        title="Calculer les mètres plancher de vos palettes"
        intro="Choisissez le format et le nombre de palettes : vous voyez la longueur de camion qu'elles occupent. Aucun compte, aucun e-mail."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>

          <PalletCalculator />
          <ToolLimits rows={LIMITS} href="/create" />

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>La formule du mètre plancher</h2>
            <p className={LP_BODY}>
              Un mètre plancher est un mètre de la longueur d&apos;un camion, sur toute sa largeur. Le calcul est : longueur × largeur ÷ 2,4, en
              mètres. C&apos;est la règle que publie{" "}
              <a href={DSV_SOURCE} className={LINK} rel="noopener" target="_blank">
                le transporteur DSV
              </a>
              , avec 0,4 mètre pour une palette Europe de 80 × 120 cm.
            </p>
            <p className={LP_BODY}>
              Le poids compte aussi. Quand rien ne peut être posé dessus, DSV compare le poids réel à 1 750 kg par mètre plancher : une
              palette Europe légère compte alors pour 700 kg. Son propre exemple utilise 1 800 kg, et d&apos;autres transporteurs ont leur
              valeur : demandez-la avant de comparer. Pour un colis, voyez le{" "}
              <Link href="/calcul-poids-volumetrique" className={LINK}>
                calcul du poids volumétrique
              </Link>
              .
            </p>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Tableau : mètres plancher par nombre de palettes</h2>
            <p className={LP_BODY}>Palettes posées au sol, non gerbées.</p>
            <div className={TABLE_BOX}>
              <table className="w-full">
                <thead>
                  <tr>
                    {["Palettes", "80 × 120 cm", "100 × 120 cm"].map((head) => (
                      <th key={head} scope="col" className={`${CELL} font-semibold`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COUNTS.map((n) => (
                    <tr key={n} className="border-t border-[var(--lp-line)]">
                      <th scope="row" className={`${CELL} font-medium`}>
                        {n}
                      </th>
                      <td className={CELL}>{formatNumber(n * palletMetres(120, 80))} m</td>
                      <td className={CELL}>{formatNumber(n * palletMetres(120, 100))} m</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Combien de palettes dans une semi-remorque ?</h2>
            <p className={LP_BODY}>
              Pour un plancher de 13,60 × 2,40 m, sans gerber. C&apos;est un calcul de place : le poids total autorisé peut arrêter le chargement
              avant.
            </p>
            <div className={TABLE_BOX}>
              <table className="w-full">
                <thead>
                  <tr>
                    {["Palette", "Par rangée", "Rangées", "Total"].map((head) => (
                      <th key={head} scope="col" className={`${CELL} font-semibold`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TRAILER_ROWS.map((row) => (
                    <tr key={row.label} className="border-t border-[var(--lp-line)]">
                      <th scope="row" className={`${CELL} font-medium`}>
                        {row.label}
                      </th>
                      <td className={CELL}>{row.perRow}</td>
                      <td className={CELL}>{row.rows}</td>
                      <td className={CELL}>{row.pallets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Avant de demander un prix</h2>
            <p className={LP_BODY}>
              Mesurez la palette chargée, pas la palette vide : ce qui dépasse compte. Notez la hauteur totale, le poids, et s&apos;il y a un quai
              ou un chariot à chaque adresse. Notre guide explique{" "}
              <Link href="/blog/envoyer-une-palette" className={LINK}>
                comment préparer et envoyer une palette
              </Link>{" "}
              et cet autre{" "}
              <Link href="/blog/comparer-les-offres-de-transport" className={LINK}>
                comment comparer les offres
              </Link>
              .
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
