import type { MetadataRoute } from "next";
import { ARTICLES } from "@/content/blog";
import { publicCorridors } from "@/server/services/corridors.service";
import { PUBLIC_PAGES, absoluteUrl } from "@/lib/seo/site";

// A fixed stamp per release: « now » on every request tells a crawler nothing
// changed on purpose. Pages change when a release does.
const RELEASE_DATE = new Date(process.env.NEXT_PUBLIC_BUILD_DATE ?? "2026-12-02T00:00:00Z");

// The corridor pages come from the database (docs/specs/corridor_pages_spec.md
// §5), through `publicCorridors`' hour-long cache — never a read per request.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PUBLIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: RELEASE_DATE,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  // Each guide carries the date of its own last change, not the release's.
  const guides: MetadataRoute.Sitemap = ARTICLES.map((article) => ({
    url: absoluteUrl(`/blog/${article.slug}`),
    lastModified: new Date(`${article.updatedAt}T00:00:00Z`),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // A read that fails must not fail the sitemap: the static pages still go out.
  const corridors = await publicCorridors.list().catch(() => []);
  return [
    ...pages,
    ...guides,
    ...corridors.map((corridor) => ({
      url: absoluteUrl(`/transport/${corridor.slug}`),
      lastModified: RELEASE_DATE,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
