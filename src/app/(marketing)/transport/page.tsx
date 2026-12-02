import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { CorridorHub } from "@/features/marketing/ui/CorridorHub";
import { publicCorridors } from "@/server/services/corridors.service";
import { OG_BASE, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd } from "@/lib/seo/structured-data";

/**
 * `/transport` — the hub of route pages (docs/specs/corridor_pages_spec.md).
 * Read through the hour-long cache in `publicCorridors`; a read that fails
 * shows the empty hub rather than an error, because this page must never be the
 * reason a visit fails.
 */

const TITLE = "Trajets de transport : demandes et transporteurs";
const DESCRIPTION =
  "Les trajets sur lesquels des clients ont publié des demandes de transport d'objets, de meubles ou de déménagement : nombre de demandes, budget habituel, transporteurs.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/transport" },
  openGraph: { ...OG_BASE, title: TITLE, description: DESCRIPTION, url: absoluteUrl("/transport") },
};

export default async function TransportHubPage() {
  const corridors = await publicCorridors.list().catch(() => []);
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Accueil", path: "/" },
          { name: "Trajets", path: "/transport" },
        ])}
      />
      <CorridorHub corridors={corridors} />
    </>
  );
}
