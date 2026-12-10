"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqPageLd } from "@/lib/seo/structured-data";
import { mailbox } from "@/lib/app-url";
import { HELP_CENTRE_ITEMS } from "@/features/marketing/faq-items";
import {
  LP_BODY,
  LP_CARD,
  LP_CONTAINER,
  LP_H3,
  MarketingPageShell,
} from "@/features/marketing/ui";

const SUPPORT_EMAIL = mailbox("support");

const LINK = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--lp-bluelink)]";

/**
 * The public help centre (public_help_spec.md). It is a page of the site, not
 * of the app: the home page, the footer and the sitemap all link here, and a
 * visitor with no session was shown the app's sidebar, bell and bottom bar,
 * none of which they could open. Nothing on it needs a session; what does —
 * the request card and the chat — is `/profile/help`.
 */
export default function PublicHelpPage() {
  const t = useTranslations("marketing.helpCentre");
  const tHelp = useTranslations("help.faq");
  const tFaq = useTranslations("marketing.faq");
  const items = HELP_CENTRE_ITEMS.map((item) => {
    const read = item.source === "help" ? tHelp : tFaq;
    return { key: item.key, question: read(`${item.key}.question`), answer: read(`${item.key}.answer`) };
  });

  return (
    <MarketingPageShell eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")}>
      <JsonLd data={faqPageLd(items.map(({ question, answer }) => ({ question, answer })))} />
      <div className={`${LP_CONTAINER} grid grid-cols-1 gap-8 pb-4 lg:grid-cols-[1.5fr_1fr]`}>
        <section aria-labelledby="help-questions">
          <h2 id="help-questions" className={LP_H3}>{t("questions")}</h2>
          {/* `details` opens without a script, so the answers are in the
              server's HTML and readable before anything hydrates. */}
          <ul className="m-0 mt-4 list-none border-t border-[var(--lp-line)] p-0">
            {items.map((item, index) => (
              <li key={item.key} className="border-b border-[var(--lp-line)]">
                <details open={index === 0} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-semibold sm:text-base [&::-webkit-details-marker]:hidden">
                    <h3 className="m-0 text-inherit">{item.question}</h3>
                    <span aria-hidden className="text-lg leading-none text-[var(--lp-bluelink)] group-open:rotate-45 motion-safe:transition-transform">+</span>
                  </summary>
                  <p className={`${LP_BODY} pb-4`}>{item.answer}</p>
                </details>
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-4">
          <div className={`${LP_CARD} gap-2.5`}>
            <h2 className={LP_H3}>{t("contact.title")}</h2>
            <p className={LP_BODY}>{t("contact.body")}</p>
            <Link href="/contact" className={LINK}>
              {t("contact.cta")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm text-[var(--lp-bluelink)] [overflow-wrap:anywhere]">
              {SUPPORT_EMAIL}
            </a>
          </div>

          <div className={`${LP_CARD} gap-2.5`}>
            <h2 className={LP_H3}>{t("account.title")}</h2>
            <p className={LP_BODY}>{t("account.body")}</p>
            <Link href="/profile/help" className={LINK}>
              {t("account.cta")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </aside>
      </div>
    </MarketingPageShell>
  );
}
