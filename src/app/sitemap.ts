import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, absoluteUrl } from "@/lib/seo/site";

// A fixed stamp per release: « now » on every request tells a crawler nothing
// changed on purpose. Pages change when a release does.
const RELEASE_DATE = new Date(process.env.NEXT_PUBLIC_BUILD_DATE ?? "2026-12-02T00:00:00Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: RELEASE_DATE,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
