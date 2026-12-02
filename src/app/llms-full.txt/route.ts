import { ARTICLES } from "@/content/blog";
import { toMarkdown } from "@/lib/blog";
import { SITE_DEFINITION, SITE_NAME, absoluteUrl } from "@/lib/seo/site";

/**
 * `/llms-full.txt` — the guides in full, as Markdown, for language models and
 * answer engines (https://llmstxt.org). The same text the pages print.
 */
export const dynamic = "force-static";

export function GET() {
  const guides = ARTICLES.map((a) => `Source : ${absoluteUrl(`/blog/${a.slug}`)}\n\n${toMarkdown(a)}`);
  const body = [`# ${SITE_NAME} — guides`, `> ${SITE_DEFINITION}`, ...guides].join("\n\n---\n\n") + "\n";
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
