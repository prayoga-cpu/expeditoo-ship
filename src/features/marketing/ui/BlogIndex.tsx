import Link from "next/link";
import type { Article, BlogCategory } from "@/content/blog/types";
import { CATEGORY_LABELS } from "@/content/blog/types";
import { articlePath, readingMinutes } from "@/lib/blog";
import { LP_CARD, LP_CONTAINER, LP_H3 } from "./styles";
import { MarketingPageShell } from "./MarketingPageShell";
import { formatDay } from "./BlogArticle";

const ORDER: BlogCategory[] = ["particuliers", "encheres", "transporteurs"];

/** `/blog` — every guide, by category, newest first (spec §3). */
export function BlogIndex({ articles }: { articles: readonly Article[] }) {
  return (
    <MarketingPageShell
      eyebrow="GUIDES"
      title="Guides pour faire transporter un objet, un meuble ou un déménagement"
      intro="Des réponses concrètes pour préparer un transport, comparer des offres et éviter les mauvaises surprises, écrites par l'équipe EXPEDITOP."
    >
      <div className={`${LP_CONTAINER} flex flex-col gap-14 pb-4`}>
        {ORDER.map((category) => {
          const items = articles.filter((a) => a.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category} aria-labelledby={`cat-${category}`} className="flex flex-col gap-4">
              <h2 id={`cat-${category}`} className={LP_H3}>
                {CATEGORY_LABELS[category]}
              </h2>
              <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
                {items.map((a) => (
                  <li key={a.slug}>
                    <Link href={articlePath(a.slug)} className={`${LP_CARD} h-full gap-2 hover:border-[var(--lp-dim)]`}>
                      <span className="text-[16.5px] leading-snug font-semibold">{a.title}</span>
                      <span className="text-[14px] leading-relaxed text-[var(--lp-muted)]">{a.description}</span>
                      <span className="mt-auto pt-2 text-[12.5px] text-[var(--lp-dim)]">
                        {formatDay(a.publishedAt)} · {readingMinutes(a)} min de lecture
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </MarketingPageShell>
  );
}
