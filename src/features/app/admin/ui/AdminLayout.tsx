"use client";

import { useEffect } from "react";
import { NotificationBell } from "@/components/NotificationBell";
import { MessagesMenu } from "@/components/MessagesMenu";
import { HeaderToolbox } from "@/components/layouts/HeaderToolbox";
import { AppVersionLink } from "@/components/ui/app-version";
import { usePathname, useRouter } from "next/navigation";
import { CHROME_BAR, ChromeCollapse, useScrollChrome } from "@/components/layouts/use-scroll-chrome";
import { ArrowLeft } from "lucide-react";
import { badgeFor } from "../nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AdminBottomNav } from "./AdminBottomNav";
import { AppSidebarHeader } from "@/components/layouts/AppSidebarHeader";
import { HeaderAccount } from "@/components/layouts/HeaderAccount";
import { AccessSwitcher } from "@/components/layouts/AccessSwitcher";
import {
  AppSidebar,
  SidebarHeading,
  SidebarLink,
  SidebarLinkSlot,
  SidebarToggle,
} from "@/components/layouts/SidebarRail";
import { useNavPrefetch } from "@/components/layouts/use-nav-prefetch";
import { useAuth } from "@/lib/auth-context";
import { RAIL, WHEN_RAIL, useSidebarRail } from "@/components/layouts/use-sidebar-rail";
import { useAdminNav } from "../hooks/useAdminNav";
import type { AdminNavCounts } from "@/server/services/admin-nav.service";
import { useTranslations } from "next-intl";
import { useActiveAccessMode } from "@/lib/use-active-access-mode";

interface AdminLayoutProps {
  children: React.ReactNode;
}

/**
 * Which badge each entry wears.
 *
 * `attention` is work waiting on staff and is loud; `info` is how much is
 * simply there — new signups, open listings, shipments in flight — and stays
 * quiet. The distinction is the whole point: an operator who cannot tell the
 * two apart at a glance stops reading either. Entries absent from this map get
 * no badge, because nothing about them is ever waiting on anyone.
 */
const BADGE_TONE: Record<keyof AdminNavCounts, "attention" | "info"> = {
  expedion: "attention",
  awards: "attention",
  applications: "attention",
  drivers: "attention",
  payments: "attention",
  support: "attention",
  feedback: "attention",
  users: "info",
  listings: "info",
  shipments: "info",
};

/** Rows held while the session's roles load. */
const SETTLING_ROWS = 8;

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const chrome = useScrollChrome();
  const router = useRouter();
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  // Only what this account's roles may open (admin-access.ts) — the same
  // table the proxy reads, so no entry here can bounce.
  const { groups, landing, counts, canOpen } = useAdminNav();
  const { mode, qualifiedModes, setMode } = useActiveAccessMode();
  const rail = useSidebarRail();
  // Every entry here depends on the roles; while the session loads the list
  // holds rows instead of drawing nothing and then everything (2.96.0 #36).
  const { isLoading: sessionLoading } = useAuth();
  useNavPrefetch(groups.flatMap((group) => group.items.map((item) => item.href)));

  // Reaching this layout at all means the session is browsing the back
  // office. The switcher badge is only a client-side preference on top of
  // the session's real roles (active-access.ts) — nothing here grants
  // access — but a stale "User" badge while the sidebar and every page on
  // screen is the admin panel is confusing, and it happens whenever someone
  // lands here without going through the switcher (a bookmark, the sign-in
  // redirect, the sidebar's "Admin Panel" link). Force it to agree with
  // where they actually are, the same way MainLayout redirects away from
  // this layout's routes when the stored mode is stale in the other
  // direction.
  //
  // Deliberately empty deps: this corrects a *stale* mode once, on mount.
  // Re-running it on every `mode` change would fight any *intentional* switch
  // away from admin made while this layout is still mounted mid-navigation —
  // the switcher's and the Back button's own `setMode` calls both need a
  // render or two before the route actually changes, and this effect was
  // winning that race, silently undoing the switch before `MainLayout` ever
  // saw the new mode.
  useEffect(() => {
    if (mode !== "admin") setMode("admin");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBack = () => {
    setMode(qualifiedModes.find((candidate) => candidate !== "admin") ?? "user");
    router.push("/profile");
  };

  // An element, not a component declared in here: a component defined inside
  // render is a new type on every render, so React threw the whole sidebar
  // away and rebuilt it each time this layout re-rendered — a badge count, a
  // path change — and a click whose press and release straddled a rebuild
  // never fired (2.96.0 #36).
  const sidebarContent = (
    <div className="flex flex-col h-full pb-4">
      {/* No subtitle: the content header already reads "Admin Panel", and the
          two sat one above the other. */}
      <AppSidebarHeader />
      {/* p-4, not px-4: the removed subtitle's bottom padding had been standing
          in for the gap under the logo. Matches the app sidebar. */}
      <nav className={cn("flex-1 min-h-0 overflow-y-auto p-4 space-y-4", RAIL.gutter)}>
        {groups.map((group) => (
          <div key={group.id} className="space-y-1" role="group" aria-label={t(`navigation.groups.${group.labelKey}`)}>
            <SidebarHeading>{t(`navigation.groups.${group.labelKey}`)}</SidebarHeading>
            {group.items.map((item) => {
              const active =
                pathname === item.href || Boolean(pathname?.startsWith(`${item.href}/`));
              return (
                <SidebarLink
                  key={item.href}
                  href={item.href}
                  label={t(`navigation.${item.labelKey}`)}
                  icon={item.icon}
                  active={active}
                  dense
                >
                  <NavBadge
                    count={badgeFor(counts, item)}
                    tone={item.badges ? BADGE_TONE[item.badges[0]] : "info"}
                    active={active}
                  />
                </SidebarLink>
              );
            })}
          </div>
        ))}
        {sessionLoading && groups.length === 0 && (
          <div className="space-y-1">
            {Array.from({ length: SETTLING_ROWS }, (_, row) => (
              <SidebarLinkSlot key={row} dense />
            ))}
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <div
      className="group/shell flex h-screen bg-background"
      {...chrome.rootProps}
      style={
        {
          "--loader-offset-mobile": "8.5rem", // Header (3rem) + Nav (5.5rem)
          "--loader-offset-desktop": "7rem", // Header + Padding buffer
        } as React.CSSProperties
      }
    >
      {/* Desktop Sidebar - Static like MainLayout */}
      <AppSidebar state={rail.state}>{sidebarContent}</AppSidebar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header - Always visible like MainLayout */}
        <ChromeCollapse hidden={chrome.hidden}>
        <header className={cn(CHROME_BAR, "shrink-0 z-40")}>
          <div className="flex items-center justify-between px-2 md:px-6 py-2 h-12">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarToggle rail={rail} />
              <h1 className="text-lg font-bold text-foreground">
                {t("panelTitle")}
              </h1>
              {/* The sidebar's switcher does not fit a rail; it rides here
                  while the sidebar is one. */}
              <AccessSwitcher className={WHEN_RAIL.sidebarOnly[rail.state]} />
              <AppVersionLink className="hidden md:inline-flex" />
            </div>
            <div className="flex items-center gap-2">
              {/* The sidebar no longer carries its own "Back to App" — this is
                  the only way out now, at every width, not just below lg.
                  A plain `Link` used to leave `mode` at "admin", so
                  `MainLayout`'s own guard sent `/profile` straight back here
                  before the click ever registered as working. */}
              <Button variant="ghost" size="sm" className="gap-2" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4" />
                {tCommon("buttons.back")}
              </Button>
              <HeaderToolbox />
              <MessagesMenu href="/admin/support" withFilters={false} />
              <NotificationBell />
              {/* `/admin/profile` is Settings, which operator and support may
                  not open; their name leads to their own first page instead
                  of a redirect. */}
              <HeaderAccount
                profileHref={
                  canOpen("/admin/profile") ? "/admin/profile" : landing ?? "/admin/profile"
                }
              />
            </div>
          </div>
        </header>
        </ChromeCollapse>

        {/* Content Area - Wrapper provides consistent padding. `relative`
            keeps absolutely positioned descendants inside this scroller — see
            MainLayout, where their escape showed up as a second scrollbar. */}
        <main
          ref={chrome.mainRef}
          className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-[var(--bottom-bar-reserve)] [--pinned-bottom:0px] [--pinned-drop:var(--bottom-bar-reserve)] lg:pb-0 overscroll-contain"
          style={{ scrollbarGutter: "stable" }}
        >
          <div className="p-2 md:p-6">{children}</div>
        </main>

        {/* Mobile Bottom Nav - INSIDE flex-col like MainLayout */}
        <AdminBottomNav />
      </div>
    </div>
  );
}

/**
 * A count on a nav entry, or nothing at all.
 *
 * Zero renders nothing rather than a "0" pill: an empty queue is the normal
 * state, and a row of noughts is nine pieces of furniture the eye has to skip
 * before finding the one number that matters. The count is also spoken —
 * `aria-hidden` on the pill with an `sr-only` phrase beside it — because "12"
 * announced on its own after a link label tells a screen-reader user nothing.
 */
function NavBadge({
  count,
  tone,
  active,
}: {
  count?: number;
  tone: "attention" | "info";
  active: boolean;
}) {
  if (!count) return null;

  return (
    <span className={cn("flex items-center", RAIL.badge)}>
      <span
        aria-hidden
        className={cn(
          "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold tabular-nums",
          // A queue that needs someone stays red on the current row too: the
          // row is a pale pill now, not a solid block that swallowed it. A
          // plain count there is a cut-out in the page's colour, in the pill's
          // own ink (it inherits it), since grey on pale blue reads poorly.
          tone === "attention"
            ? "bg-destructive text-white"
            : active
              ? "bg-background"
              : "bg-muted-foreground/15 text-muted-foreground"
        )}
      >
        {count > 99 ? "99+" : count}
      </span>
      <span className="sr-only">{count}</span>
    </span>
  );
}
