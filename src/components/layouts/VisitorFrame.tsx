"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { BrandWordmark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CHROME_BAR, CHROME_LIFT, useScrollChrome } from "./use-scroll-chrome";

/**
 * What surrounds an app page a visitor may read without a session — today one
 * job's page, linked from the home page (public_help_spec.md §4). Not the
 * app's shell: its sidebar, bell, messages and bottom bar all lead to sign-in,
 * so a visitor was shown eight ways to a page they could not open. Here there
 * are three: the site, sign in, sign up — the last two coming back to this page.
 *
 * `<main>` scrolls and is `relative`, like the shells', because the pages
 * under it pin their own bars against it (CLAUDE.md gotcha 14).
 */
export function VisitorFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("common.visitor");
  const back = `?callbackUrl=${encodeURIComponent(usePathname() ?? "/")}`;

  const chrome = useScrollChrome();

  return (
    <div
      // This frame's bar never hides, so it is lifted whenever the page has scrolled.
      data-lifted={chrome.scrolled ? "true" : "false"}
      className="group/shell flex h-dvh flex-col bg-background text-foreground [--bottom-bar-reserve:env(safe-area-inset-bottom,0px)]"
    >
      <header
        className={cn(
          "shrink-0",
          CHROME_BAR,
          CHROME_LIFT,
          "motion-safe:transition-[background-color,box-shadow]"
        )}
      >
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-6">
          <Link href="/" aria-label={t("home")} className="flex min-h-11 items-center">
            <BrandWordmark size={28} />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href={`/signin${back}`}>{t("signIn")}</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`/signup${back}`}>{t("signUp")}</Link>
            </Button>
          </div>
        </div>
      </header>
      <main ref={chrome.mainRef} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-[var(--bottom-bar-reserve)] [--pinned-bottom:0px]">
        <div className="p-2 md:p-6">{children}</div>
      </main>
    </div>
  );
}
