"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackagePlus, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { useAuth } from "@/lib/auth-context";
import { useCarrierApplication } from "@/features/app/carrier/hooks/useCarrier";
import { cn } from "@/lib/utils";

/**
 * The two things someone came here to do, in the header chrome.
 *
 * Modelled on Cocolis, whose header carries its primary verbs ("Expédier ou
 * recevoir un colis", "Voir les annonces") beside the account controls rather
 * than leaving the bar empty. Ours had a logo on the left and three utility
 * controls on the right with nothing between them, while posting a request was
 * reachable only from the sidebar — which does not exist below `xl`.
 *
 * The two verbs are gated apart. Posting is offered to anyone with a session,
 * because `POST /api/listings` asks for exactly that and every new signup lands
 * on `shipper` — gating it on driver access left a brand-new account staring at
 * an empty bar that reads as broken. The board stays behind driver access, so
 * an applicant who has not been approved yet is not shown jobs they cannot bid
 * on. `carrier` counts as `driver`: approval grants both (`carrier.service.ts`)
 * and they are one person here — the same collapse `primaryRole` makes.
 * An applicant whose file is in review also gets the board: they can read it
 * (the API only asks for a session) and « Voir les demandes » is the answer to
 * "what will I be bidding on", with `JobBoard` saying bidding opens on
 * approval. A pending driver who finds no jobs anywhere reports « I cannot see
 * the announcements ». Deliberately not `primaryRole` itself, which answers "which label do we
 * print" and would hide the board from an admin who is also an approved driver.
 */
const ACTIONS = [
  // Distinct glyphs on purpose. The sidebar draws jobs with a PlusCircle,
  // which sits fine under a text label in a vertical list but reads as a
  // second "create" button next to PackagePlus at header size — post and
  // browse are opposite intents and must not look like one control.
  {
    href: "/create",
    labelKey: "requestTransport",
    icon: PackagePlus,
    driverOnly: false,
  },
  { href: "/expedion", labelKey: "jobs", icon: Search, driverOnly: true },
] as const;

export function HeaderQuickActions() {
  const pathname = usePathname();
  const t = useTranslations("common.navigation");
  const { user, isLoading } = useAuth();

  const roles = user?.roles ?? [];
  const isDriver = roles.includes("driver") || roles.includes("carrier");
  const { data: application } = useCarrierApplication({ enabled: !!user && !isDriver });
  const canSeeBoard = isDriver || !!application;

  // Nothing while the session resolves, and nothing for a visitor: buttons that
  // appear a beat after the header paints shove the language toggle sideways
  // under the cursor.
  if (isLoading || !user) return null;

  const actions = ACTIONS.filter(({ driverOnly }) => canSeeBoard || !driverOnly);

  return (
    <>
      <div className="flex min-w-0 items-center gap-0.5 max-md:hidden">
        {actions.map(({ href, labelKey, icon: Icon }) => {
          const isActive = pathname === href || pathname?.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              // The label is the accessible name in both layouts — below `lg`
              // the button is the icon alone, and an icon with no name is a
              // button nobody can find by voice or by screen reader.
              aria-label={t(labelKey)}
              title={t(labelKey)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors md:px-3",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {/* The words from `lg`. From 768 to 1023 px the bar also carries
                  the access switcher, the version, the toolbox, the envelope,
                  the bell and the account's name: the label ran under the
                  toolbox's icons and neither could be read (seen at 820 px
                  while checking STATUS K2, 2026-12-11). */}
              <span className="hidden truncate lg:inline">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
      {/* Carried here rather than in the header so the rule disappears with
          the buttons instead of hanging beside the language toggle alone. It
          rides the same early return as they do, and every session keeps at
          least the posting verb, so it is never drawn with nothing to separate. */}
      <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border max-md:hidden" />
    </>
  );
}
