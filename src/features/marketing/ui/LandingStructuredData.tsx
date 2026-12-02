"use client";

import { useTranslations } from "next-intl";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ_ITEMS } from "../faq-items";
import { faqPageLd, organizationLd, serviceLd, webSiteLd } from "@/lib/seo/structured-data";

/**
 * The home page's structured data: who the site is, what it offers, and its
 * own questions with their answers — read from the same catalogue the FAQ
 * section prints, so the two cannot say different things. A client component
 * only because `useTranslations` is how the page reads its catalogue; the
 * `<script>` is in the server's HTML all the same, which is what a crawler reads.
 */
export function LandingStructuredData() {
  const t = useTranslations("marketing.faq");
  const tHelp = useTranslations("help.faq");
  const faq = FAQ_ITEMS.map((item) => {
    const read = item.source === "help" ? tHelp : t;
    return { question: read(`${item.key}.question`), answer: read(`${item.key}.answer`) };
  });
  return <JsonLd data={[organizationLd(), webSiteLd(), serviceLd(), faqPageLd(faq)]} />;
}
