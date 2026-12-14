"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  LP_BODY,
  LP_BTN_PRIMARY,
  LP_CONTAINER,
  LP_H3,
  MarketingCardGrid,
  MarketingPageShell,
} from "@/features/marketing/ui";
import { NAV_CARRIER_CTA } from "@/features/marketing/ui/nav-groups";

/**
 * The carrier's own public page (H2): what the app does for someone who
 * transports, and how to get in. The home page had one band for it and the
 * header's « Devenir transporteur » sent a visitor straight to sign-in with
 * none of this said.
 *
 * Every line is something the app does today. No payout delay, no earnings
 * figure, no comparison with another service (`payout-claims.test.ts`,
 * decision of 2026-12-10 on A4); the button is the application page, which
 * sends a signed-out visitor to sign in and back.
 */
export default function BecomeCarrierPage() {
  const t = useTranslations("marketing.driverPage");

  return (
    <MarketingPageShell eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")}>
      <div className={`${LP_CONTAINER} flex flex-col gap-14 pb-4`}>
        <section className="flex flex-col gap-6">
          <h2 className={LP_H3}>{t("advantages.title")}</h2>
          <MarketingCardGrid namespace="marketing.driverPage.advantages" numbered={false} />
        </section>

        <section className="flex flex-col gap-6">
          <h2 className={LP_H3}>{t("steps.title")}</h2>
          <MarketingCardGrid namespace="marketing.driverPage.steps" />
        </section>

        <section className="flex max-w-[720px] flex-col gap-3">
          <h2 className={LP_H3}>{t("file.title")}</h2>
          <p className={LP_BODY}>{t("file.body")}</p>
          <p className={LP_BODY}>{t("file.notice")}</p>
          <p className={LP_BODY}>
            <Link href="/verification" className="text-[var(--lp-bluelink)] underline">
              {t("file.link")}
            </Link>
          </p>
        </section>

        <section className="flex flex-wrap items-center gap-4">
          <Link href={NAV_CARRIER_CTA.href} className={`${LP_BTN_PRIMARY} px-7 py-3.5 text-[15px]`}>
            {t("cta")}
          </Link>
          <Link
            href="/blog/devenir-transporteur-occasionnel"
            className="text-[15px] text-[var(--lp-muted)]"
          >
            {t("ctaSecondary")}
          </Link>
        </section>
      </div>
    </MarketingPageShell>
  );
}
