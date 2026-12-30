import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  EXAMPLES,
  FAQ,
  ITEMS,
  PAGE_DESCRIPTION,
  PAGE_PATH,
  PAGE_TITLE,
  dimensions,
  formatVolume,
  itemVolume,
  objectsVolume,
  vehicleFor,
  volumeToPlan,
} from "@/content/moving-volume";
import { MarketingPageShell } from "@/features/marketing/ui/MarketingPageShell";
import { VolumeCalculator } from "@/features/marketing/ui/VolumeCalculator";
import { LP_BODY, LP_BTN_PRIMARY, LP_CARD, LP_CONTAINER, LP_H3 } from "@/features/marketing/ui/styles";
import { OG_BASE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd, faqPageLd } from "@/lib/seo/structured-data";

/** The moving-volume calculator (docs/specs/moving_volume_spec.md). French only, like the guides. */
export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: { ...OG_BASE, title: PAGE_TITLE, description: PAGE_DESCRIPTION, url: absoluteUrl(PAGE_PATH) },
};

const LINK = "text-[var(--lp-bluelink)] underline underline-offset-2";
const TABLE_BOX = "overflow-x-auto rounded-[16px] border border-[var(--lp-line)]";
const CELL = "px-3 py-2 text-left align-top text-[13px] sm:text-[14px]";

export default function MovingVolumePage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Calcul du volume d'un déménagement", path: PAGE_PATH },
          ]),
          faqPageLd(FAQ),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Calculateur de volume de déménagement",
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
        title="Calculer le volume d'un déménagement en m³"
        intro="Indiquez vos meubles et vos cartons : le volume s'additionne, avec les dimensions affichées pour chaque objet. Aucun compte, aucun e-mail."
      >
        <div className={`${LP_CONTAINER} flex flex-col gap-10 pb-4 sm:gap-14`}>
          <VolumeCalculator />

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Combien de m³ pour un studio, un appartement ou une maison ?</h2>
            <p className={LP_BODY}>
              La surface ne dit pas tout : deux appartements de même taille peuvent contenir des volumes très différents. Voici quatre listes
              d&apos;exemple, additionnées avec les dimensions de cette page. Ce ne sont pas des moyennes.
            </p>
            <div className={TABLE_BOX}>
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr>
                    {["Logement d'exemple", "Objets seuls", "À prévoir", "Véhicule"].map((head) => (
                      <th key={head} scope="col" className={`${CELL} font-semibold`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {EXAMPLES.map((example) => {
                    const volume = volumeToPlan(example.quantities);
                    return (
                      <tr key={example.id} className="border-t border-[var(--lp-line)]">
                        <th scope="row" className={`${CELL} font-medium`}>
                          {example.label}
                          <span className="block text-[12px] font-normal text-[var(--lp-muted)]">{example.note}</span>
                        </th>
                        <td className={CELL}>{formatVolume(objectsVolume(example.quantities))}</td>
                        <td className={CELL}>{formatVolume(volume)}</td>
                        <td className={CELL}>{vehicleFor(volume) ?? "plusieurs voyages, ou un camion plus grand"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Volume des meubles courants en m³</h2>
            <p className={LP_BODY}>
              Longueur × largeur × hauteur, pour des modèles courants. Le vôtre est plus grand ? Mesurez-le : notre guide explique{" "}
              <Link href="/blog/mesurer-et-peser-un-objet-a-transporter" className={LINK}>
                comment mesurer et peser un objet
              </Link>
              .
            </p>
            <div className={TABLE_BOX}>
              <table className="w-full">
                <thead>
                  <tr>
                    {["Objet", "Dimensions", "Volume"].map((head) => (
                      <th key={head} scope="col" className={`${CELL} font-semibold`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((item) => (
                    <tr key={item.id} className="border-t border-[var(--lp-line)]">
                      <th scope="row" className={`${CELL} font-medium`}>
                        {item.label}
                      </th>
                      <td className={`${CELL} text-[var(--lp-muted)]`}>{dimensions(item)}</td>
                      <td className={`${CELL} whitespace-nowrap`}>{formatVolume(itemVolume(item))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex max-w-[760px] flex-col gap-3">
            <h2 className={LP_H3}>Réduire le volume avant le départ</h2>
            <p className={LP_BODY}>
              Démontez d&apos;abord les armoires et les lits : une armoire de deux portes passe de 1,2 m³ montée à 0,3 m³ en panneaux.
              Glissez le linge dans les valises, remplissez les tiroirs légers, et videz la cave avant de compter.
            </p>
            <p className={LP_BODY}>
              Pour quelques meubles seulement, un camion entier n&apos;est pas toujours nécessaire. Comparez{" "}
              <Link href="/blog/petit-demenagement-utilitaire-ou-transporteur" className={LINK}>
                louer un utilitaire ou passer par un transporteur
              </Link>
              , et lisez{" "}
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

          <section className={`${LP_CARD} max-w-[760px] items-start gap-3`}>
            <h2 className={LP_H3}>Votre volume est prêt ?</h2>
            <p className={LP_BODY}>
              Décrivez votre déménagement : des transporteurs vérifiés vous envoient leur prix. Publier est gratuit, vous ne payez
              qu&apos;en acceptant une offre.
            </p>
            <Link href="/create?type=moving" className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
              Publier ma demande
            </Link>
          </section>
        </div>
      </MarketingPageShell>
    </>
  );
}
