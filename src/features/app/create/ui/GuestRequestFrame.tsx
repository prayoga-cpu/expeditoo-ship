"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BrandWordmark } from "@/components/ui/brand-mark";
import { GUEST_SIGNIN_PATH } from "../guest-request";

/**
 * What surrounds a guest's request: the brand, a way back to the site, and
 * sign-in for someone who already has an account. Deliberately not the app's
 * shell — nothing in it is reachable without a session
 * (guest_request_spec.md §1).
 */
export function GuestRequestFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("create.guest");

  // No bottom navigation here: the form's pinned bar sits on the screen's own
  // edge (create_redesign_spec.md §3.3).
  return (
    <div className="min-h-dvh bg-background text-foreground [--bottom-bar-reserve:env(safe-area-inset-bottom,0px)]">
      {/* No line under it (page_surfaces_spec.md §3): this bar scrolls away
          with the page, so it needs no edge at all. */}
      <header>
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-3 sm:px-6">
          <Link href="/" aria-label={t("home")} className="flex min-h-11 items-center">
            <BrandWordmark size={28} />
          </Link>
          <Link
            href={GUEST_SIGNIN_PATH}
            className="flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
          >
            {t("signIn")}
          </Link>
        </div>
      </header>
      <main className="relative px-2 py-3 sm:px-0 sm:py-2">{children}</main>
    </div>
  );
}
