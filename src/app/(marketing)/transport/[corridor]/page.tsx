import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { CorridorPage } from "@/features/marketing/ui/CorridorPage";
import { corridorDescription, corridorPath, corridorTitle, routeLabel, townLabel } from "@/features/marketing/corridor-copy";
import { publicCorridors } from "@/server/services/corridors.service";
import { OG_BASE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd, type JsonLd as JsonLdData } from "@/lib/seo/structured-data";

/**
 * `/transport/lyon-vers-nantes` (docs/specs/corridor_pages_spec.md). A corridor
 * under the bar is a 404, not a noindexed page: it does not exist yet. The slug
 * is looked up, never parsed. Read through the hour-long cache in
 * `publicCorridors`.
 */

type Props = { params: Promise<{ corridor: string }> };

// One read serves the metadata and the page.
const load = cache(async (slug: string) =>
  /^[a-z0-9-]{3,120}$/.test(slug) ? publicCorridors.getBySlug(slug) : null
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { corridor: slug } = await params;
  const corridor = await load(slug);
  if (!corridor) return { title: "Trajet introuvable", robots: { index: false } };

  const title = corridorTitle(corridor);
  const description = corridorDescription(corridor);
  const path = corridorPath(corridor.slug);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, title, description, url: absoluteUrl(path) },
  };
}

function serviceLd(corridor: NonNullable<Awaited<ReturnType<typeof load>>>): JsonLdData {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Transport ${routeLabel(corridor)}`,
    serviceType: "Mise en relation avec des transporteurs",
    url: absoluteUrl(corridorPath(corridor.slug)),
    provider: { "@id": `${absoluteUrl("/")}#organization`, "@type": "Organization", name: SITE_NAME },
    areaServed: [
      { "@type": "Place", name: townLabel(corridor.from) },
      { "@type": "Place", name: townLabel(corridor.to) },
    ],
  };
}

export default async function TransportCorridorPage({ params }: Props) {
  const { corridor: slug } = await params;
  const corridor = await load(slug);
  if (!corridor) notFound();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Trajets", path: "/transport" },
            { name: routeLabel(corridor), path: corridorPath(corridor.slug) },
          ]),
          serviceLd(corridor),
        ]}
      />
      <CorridorPage corridor={corridor} />
    </>
  );
}
