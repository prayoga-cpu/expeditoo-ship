import Link from "next/link";
import type { Article, Block } from "@/content/blog/types";
import { CATEGORY_LABELS } from "@/content/blog/types";
import { articlePath, contents, ctaHref, headingId, parseInline, readingMinutes } from "@/lib/blog";
import { LP_BTN_PRIMARY, LP_CARD, LP_H3, LP_PROSE_CONTAINER } from "./styles";
import { MarketingPageShell } from "./MarketingPageShell";

/**
 * A guide (docs/specs/blog_guides_spec.md §3). A server component, French
 * only. Everything a reader or a crawler needs is in the HTML: the body, the
 * contents list and the questions are printed, never behind a script.
 */
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
export const formatDay = (isoDay: string) => LONG_DATE.format(new Date(`${isoDay}T00:00:00Z`));

const PROSE = "text-[16.5px] leading-[1.75] font-medium text-pretty text-[var(--lp-text)]";
const LINK = "text-[var(--lp-bluelink)] underline underline-offset-2";

/** Renders the two inline marks; an external link opens safely, an internal one is a `Link`. */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, index) => {
        if (part.kind === "bold") return <strong key={index}>{part.text}</strong>;
        if (part.kind === "text") return part.text;
        return part.href.startsWith("/") ? (
          <Link key={index} href={part.href} className={LINK}>
            {part.text}
          </Link>
        ) : (
          <a key={index} href={part.href} className={LINK} target="_blank" rel="noopener noreferrer">
            {part.text}
          </a>
        );
      })}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 id={headingId(block.text)} className={`${LP_H3} scroll-mt-24 pt-4`}>
          {block.text}
        </h2>
      );
    case "h3":
      return <h3 className="m-0 pt-2 text-[17px] font-semibold">{block.text}</h3>;
    case "ul":
      return (
        <ul className={`${PROSE} m-0 flex list-disc flex-col gap-2 pl-6`}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className={`${PROSE} m-0 flex list-decimal flex-col gap-2 pl-6`}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ol>
      );
    case "callout":
      return (
        <aside className={`${LP_CARD} gap-1.5`}>
          <strong className="text-[15px]">{block.title}</strong>
          <p className={`${PROSE} m-0 text-[15.5px]`}>
            <Inline text={block.text} />
          </p>
        </aside>
      );
    default:
      return (
        <p className={`${PROSE} m-0`}>
          <Inline text={block.text} />
        </p>
      );
  }
}

export function BlogArticle({ article, related }: { article: Article; related: Article[] }) {
  const toc = contents(article);

  return (
    <MarketingPageShell eyebrow={CATEGORY_LABELS[article.category].toUpperCase()} title={article.title} intro={article.lead}>
      <article className={`${LP_PROSE_CONTAINER} flex flex-col gap-6 pb-4`}>
        <nav aria-label="Fil d'Ariane" className="text-[13px] text-[var(--lp-muted)]">
          <Link href="/">Accueil</Link> › <Link href="/blog">Guides</Link> › <span>{article.title}</span>
        </nav>
        <p className="m-0 text-[13px] text-[var(--lp-muted)]">
          Par l&apos;équipe EXPEDITOP · mis à jour le <time dateTime={article.updatedAt}>{formatDay(article.updatedAt)}</time> ·{" "}
          {readingMinutes(article)} min de lecture
        </p>

        {toc.length >= 3 ? (
          <nav aria-label="Sommaire" className={`${LP_CARD} gap-2`}>
            <strong className="text-[14px]">Dans ce guide</strong>
            <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-[14.5px]">
              {toc.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className={LINK}>
                    {entry.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {article.blocks.map((block, index) => (
          <BlockView key={index} block={block} />
        ))}

        <section aria-labelledby="faq" className="flex flex-col gap-4">
          <h2 id="faq" className={`${LP_H3} pt-4`}>
            Questions fréquentes
          </h2>
          {article.faq.map((item) => (
            <div key={item.question} className="flex flex-col gap-1.5">
              <h3 className="m-0 text-[16.5px] font-semibold">{item.question}</h3>
              <p className={`${PROSE} m-0`}>
                <Inline text={item.answer} />
              </p>
            </div>
          ))}
        </section>

        <section className={`${LP_CARD} items-start gap-3`}>
          <h2 className={LP_H3}>Un transport à organiser ?</h2>
          <p className={`${PROSE} m-0 text-[15.5px]`}>
            Décrivez ce que vous transportez : des transporteurs vérifiés vous envoient leur prix. Publier est gratuit, vous ne payez
            qu&apos;en acceptant une offre.
          </p>
          <Link href={ctaHref(article)} className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
            Publier ma demande
          </Link>
        </section>

        {related.length > 0 ? (
          <section aria-labelledby="related" className="flex flex-col gap-3">
            <h2 id="related" className={LP_H3}>
              À lire ensuite
            </h2>
            <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link href={articlePath(item.slug)} className={`${LP_CARD} h-full gap-1 text-[14.5px] font-medium hover:border-[var(--lp-dim)]`}>
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </MarketingPageShell>
  );
}
