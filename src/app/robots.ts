import type { MetadataRoute } from "next";
import { AI_CRAWLERS, PRIVATE_PATHS, absoluteUrl, siteOrigin } from "@/lib/seo/site";

/**
 * `robots.txt`. Production only: every other deployment answers
 * `X-Robots-Tag: noindex` (next.config.mjs), and a preview must not invite
 * crawlers with a sitemap either.
 */
export default function robots(): MetadataRoute.Robots {
  const production = process.env.NEXT_PUBLIC_APP_ENV === "production";
  if (!production) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const disallow = [...PRIVATE_PATHS];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      // Named so the intent is on record: answer engines may read the public pages.
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteOrigin(),
  };
}
