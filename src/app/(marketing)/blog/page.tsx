import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARTICLES } from "@/content/blog";
import { BlogIndex } from "@/features/marketing/ui/BlogIndex";
import { articlePath } from "@/lib/blog";
import { OG_BASE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";
import { breadcrumbLd } from "@/lib/seo/structured-data";

const TITLE = "Guides : faire transporter un objet, un meuble ou un déménagement";
const DESCRIPTION =
  "Emballer, mesurer, comparer des offres, transporter un piano ou un lot d'enchères, envoyer un objet à l'étranger : les guides d'EXPEDITOP pour préparer un transport sans mauvaise surprise.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/feed.xml" } },
  openGraph: { ...OG_BASE, title: TITLE, description: DESCRIPTION, url: absoluteUrl("/blog") },
};

export default function BlogPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Guides", path: "/blog" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "Blog",
            name: `Guides ${SITE_NAME}`,
            url: absoluteUrl("/blog"),
            inLanguage: "fr-FR",
            blogPost: ARTICLES.map((a) => ({
              "@type": "BlogPosting",
              headline: a.title,
              url: absoluteUrl(articlePath(a.slug)),
              datePublished: a.publishedAt,
            })),
          },
        ]}
      />
      <BlogIndex articles={ARTICLES} />
    </>
  );
}
