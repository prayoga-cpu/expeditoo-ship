import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ, LIMITS, PAGE_DESCRIPTION, PAGE_PATH, PAGE_TITLE, PARCEL_SOURCE, ROAD_SOURCE, SIZES, formatNumber, volumetric } from "@/content/volumetric-weight";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { VolumetricCalculator } from "@/features/marketing/ui/VolumetricCalculator";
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

export default function VolumetricWeightPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Calcul du poids volumétrique", path: PAGE_PATH },
          ]),
          faqPageLd(FAQ),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Calculateur de poids volumétrique",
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
        title="Calculer le poids volumétrique d'un colis"
        intro="Un grand carton léger peut coûter plus cher qu'un petit carton lourd. Voyez le poids que le transporteur va compter. Aucun compte, aucun e-mail."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>

          <VolumetricCalculator />
          <ToolLimits rows={LIMITS} href="/create" />

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>La formule, et pourquoi elle existe</h2>
            <p className={LP_BODY}>
              Un avion ou un camion se remplit souvent avant d&apos;atteindre son poids maximal. Les transporteurs convertissent donc la place
              occupée en kilos, puis comptent le plus élevé des deux poids.
            </p>
            <p className={LP_BODY}>
              <strong>Colis express ou aérien :</strong> longueur × largeur × hauteur en centimètres, divisé par 5 000. C&apos;est le diviseur que{" "}
              <a href={PARCEL_SOURCE} className={LINK} rel="noopener" target="_blank">
                Sendcloud relève
              </a>{" "}
              pour DHL Express, UPS, FedEx, et pour Chronopost et Colissimo par avion.
            </p>
            <p className={LP_BODY}>
              <strong>Par la route :</strong> 333 kg par mètre cube pour une marchandise gerbable, d&apos;après{" "}
              <a href={ROAD_SOURCE} className={LINK} rel="noopener" target="_blank">
                DSV
              </a>
              . Si rien ne peut être posé dessus, on compte en{" "}
              <Link href="/calcul-metre-plancher" className={LINK}>
                mètres plancher
              </Link>
              .
            </p>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Poids volumétrique des cartons courants</h2>
            <p className={LP_BODY}>Avec le diviseur 5 000. Mesurez le carton fermé, à l&apos;endroit le plus large.</p>
            <div className={TABLE_BOX}>
              <table className="w-full">
                <thead>
                  <tr>
                    {["Carton", "Dimensions", "Poids volumétrique"].map((head) => (
                      <th key={head} scope="col" className={`${CELL} font-semibold`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SIZES.map((size) => (
                    <tr key={size.label} className="border-t border-[var(--lp-line)]">
                      <th scope="row" className={`${CELL} font-medium`}>
                        {size.label}
                      </th>
                      <td className={`${CELL} text-[var(--lp-muted)]`}>{size.box.join(" × ")} cm</td>
                      <td className={CELL}>{formatNumber(volumetric(size.box[0], size.box[1], size.box[2], "parcel"))} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Quand un colis n&apos;est plus la bonne solution</h2>
            <p className={LP_BODY}>
              Un meuble, un vélo ou un objet volumineux et léger est mal servi par cette règle : il paie surtout de l&apos;air. Un transporteur qui
              fait déjà le trajet regarde plutôt la place dans son véhicule. Notre guide explique{" "}
              <Link href="/blog/mesurer-et-peser-un-objet-a-transporter" className={LINK}>
                comment mesurer et peser un objet
              </Link>{" "}
              et cet autre{" "}
              <Link href="/blog/prix-du-transport-d-un-meuble" className={LINK}>
                ce qui fait le prix du transport d&apos;un meuble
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
