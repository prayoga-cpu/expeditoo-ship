import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARTICLES, articleBySlug } from "@/content/blog";
import { BlogArticle } from "@/features/marketing/ui/BlogArticle";
import { articlePath, relatedArticles, wordCount } from "@/lib/blog";
import { OG_BASE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";
import { blogPostingLd, breadcrumbLd, faqPageLd } from "@/lib/seo/structured-data";

/**
 * `/blog/<slug>` (docs/specs/blog_guides_spec.md §3). The guides are data in
 * the repository, so every page is known at build time; an unknown slug is a 404.
 */
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = articleBySlug(slug);
  if (!article) return { title: "Guide introuvable", robots: { index: false } };

  const path = articlePath(article.slug);
  const image = { url: `${path}/og`, width: 1200, height: 630, alt: article.title };
  return {
    title: article.title,
    description: article.description,
    alternates: { canonical: path },
    openGraph: {
      ...OG_BASE,
      type: "article",
      title: article.title,
      description: article.description,
      url: absoluteUrl(path),
      images: [image],
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: [SITE_NAME],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.description, images: [image.url] },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = articleBySlug(slug);
  if (!article) notFound();

  const path = articlePath(article.slug);
  return (
    <>
      <JsonLd
        data={[
          blogPostingLd({
            headline: article.title,
            description: article.description,
            path,
            imagePath: `${path}/og`,
            publishedAt: article.publishedAt,
            updatedAt: article.updatedAt,
            words: wordCount(article),
          }),
          breadcrumbLd([
            { name: "Accueil", path: "/" },
            { name: "Guides", path: "/blog" },
            { name: article.title, path },
          ]),
          faqPageLd(article.faq.map((f) => ({ question: f.question, answer: f.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }))),
        ]}
      />
      <BlogArticle article={article} related={relatedArticles(article, ARTICLES)} />
    </>
  );
}
