import { ARTICLES } from "@/content/blog";
import { rssFeed } from "@/lib/blog";
import { SITE_NAME, absoluteUrl } from "@/lib/seo/site";

/** `/blog/feed.xml` — RSS 2.0 of the guides, newest first. */
export const dynamic = "force-static";

export function GET() {
  const xml = rssFeed(ARTICLES, {
    title: `Guides ${SITE_NAME}`,
    description: "Guides pour faire transporter un objet, un meuble ou un déménagement.",
    url: absoluteUrl,
  });
  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
