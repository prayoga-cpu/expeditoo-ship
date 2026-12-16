"use client";

import type React from "react";
import { Fragment, useEffect, useState } from "react";
import {
  AppSidebar,
  SidebarHeading,
  SidebarLink,
  SidebarLinkSlot,
  SidebarToggle,
} from "./SidebarRail";
import { useNavPrefetch } from "./use-nav-prefetch";
import { RAIL, WHEN_RAIL, useSidebarRail, type SidebarRail } from "./use-sidebar-rail";
import { BottomNav } from "../BottomNav";
import { NotificationBell } from "../NotificationBell";
import { MessagesMenu } from "@/components/MessagesMenu";
import { HeaderToolbox } from "./HeaderToolbox";
import { AppVersionLink } from "../ui/app-version";
import { AppSidebarHeader } from "./AppSidebarHeader";
import { AccessSwitcher } from "./AccessSwitcher";
import { HeaderQuickActions } from "./HeaderQuickActions";
import { HeaderAccount } from "./HeaderAccount";
import { BrandWordmark } from "@/components/ui/brand-mark";
import { PageLoader } from "@/components/ui/page-loader";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CHROME_BAR, ChromeCollapse, useScrollChrome } from "@/components/layouts/use-scroll-chrome";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useUnreadMessages } from "@/features/app/messages/hooks";
import {
  Home,
  Package,
  PlusCircle,
  MessageSquare,
  User,
  ClipboardList,
  PackagePlus,
  Boxes,
  Route,
  Wallet,
  Shield,
  HandCoins,
  Truck,
  type LucideIcon,
  Navigation,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { RequiredContactDialog } from "@/features/app/profile/ui/RequiredContactDialog";
import { hasAdminAccess, modeLanding } from "@/lib/active-access";
import { useActiveAccessMode } from "@/lib/use-active-access-mode";
import { useApplicationNav } from "@/lib/use-application-nav";
import { useCarrierApplication } from "@/features/app/carrier/hooks/useCarrier";
import { DriverOnboardingDialog } from "@/features/app/carrier/ui/DriverOnboardingDialog";

interface MainLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  /** Where an application stands, as a pill — the driver entry only. */
  status?: string;
  /** Sets an entry apart from the ordinary destinations: `destructive` for
   * the one that leaves for the back office, `success` (the Driver badge's
   * colour) for the way into becoming a driver. */
  accent?: "destructive" | "success";
  /** The sidebar heading this entry sits under (`common.navigation.groups`).
   * Entries without one — Home — head the list. */
  group?: "requests" | "work" | "money" | "account";
  /** Replaces the plain navigation: "My application" flips access mode
   * first, « Devenir chauffeur » opens the onboarding dialog instead. */
  onSelect?: () => void;
}

const ACCENT_CLASSES: Record<NonNullable<NavItem["accent"]>, { active: string; idle: string }> = {
  destructive: {
    active: "bg-destructive text-destructive-foreground",
    idle: "text-destructive hover:bg-destructive/10 hover:text-destructive",
  },
  // Tinted rather than filled when active: dark mode's `--success` is a light
  // green and `--success-foreground` stays white, which does not read on it.
  success: {
    active: "tone-success",
    idle: "text-success hover:bg-success/10 hover:text-success",
  },
};

/** Rows held below Home while the session settles: about what a requester
 * (six) or a driver (seven) ends up with, so the column does not jump. */
const SETTLING_ROWS = 6;

export function MainLayout({ children }: MainLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { unreadCount } = useUnreadMessages();
  const t = useTranslations("common.navigation");
  const tGroups = useTranslations("common.navigation.groups");
  const { user, isLoading: sessionLoading } = useAuth();
  const roles = user?.roles ?? [];
  const hasBackOffice = hasAdminAccess(roles);
  const hasDriverRole = roles.includes("driver") || roles.includes("carrier");
  const { mode } = useActiveAccessMode();
  const applicationNav = useApplicationNav();
  const tStatus = useTranslations("carrier.onboarding.status");
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const rail = useSidebarRail();
  const chrome = useScrollChrome();
  // User mode renders the driver entry below. Driver mode carries « Mon dossier »
  // only while the file is not approved: once it is, the application lives in
  // Profile, and a suspended or deregistered driver — who still needs it, to
  // deregister or apply again — gets the entry back. Admin mode never gets here.
  const { data: application, isLoading: applicationLoading } = useCarrierApplication({
    enabled: mode !== "admin",
  });
  // Which entries the list holds, and where Messages and Profile fall in it,
  // depends on both answers. Until they are in, the list is Home and held
  // rows — the server renders it that way, so a link is never drawn in one
  // place and then moved (2.96.0 #36).
  const navSettling = sessionLoading || applicationLoading;

  // Admin is its own area (`AdminLayout`, a separate route segment) — a
  // MainLayout page (bookmarked, or landed on by a fresh sign-in that
  // resolves straight to "admin" for an admin+carrier account) must not
  // render the ordinary app sidebar while that's the active mode. The
  // explicit switcher click already lands here correctly (crossing into
  // `/admin/*` is always a real layout remount); this covers the stale/
  // defaulted-mode case that click doesn't.
  const adminLanding = modeLanding("admin", roles);
  useEffect(() => {
    if (mode === "admin") router.replace(adminLanding);
  }, [mode, router, adminLanding]);

  const home = { href: "/home", label: t("home"), icon: Home };
  const jobs = { href: "/expedion", label: t("jobs"), icon: PlusCircle };
  const messages = {
    href: "/messages",
    label: t("messages"),
    icon: MessageSquare,
    badge: unreadCount > 0 ? unreadCount : undefined,
  };
  const profile = { href: "/profile", label: t("profile"), icon: User };

  /** The way into driving, or where the application stands
   * (become_driver_spec.md §3). Set apart in the Driver badge's green the
   * way « Panneau d'administration » is set apart in red: this sidebar had
   * no way in at all, while the mobile bar did. Before an application
   * exists it explains the path first, in a dialog, rather than dropping
   * someone into a SIRET form cold. */
  const driverEntry: NavItem = application
    ? {
        href: "/carrier/application",
        label: t("myApplication"),
        icon: ClipboardList,
        accent: "success",
        status: tStatus(application.status),
        onSelect: applicationNav,
      }
    : {
        href: "/carrier/application",
        label: t("becomeDriver"),
        icon: Truck,
        accent: "success",
        onSelect: () => setOnboardingOpen(true),
      };

  /** Someone who has not (yet) moved past posting and applying. */
  const userNavItems: NavItem[] = [
    home,
    { href: "/create", label: t("requestTransport"), icon: PackagePlus, group: "requests" },
    { href: "/listings/me", label: t("myRequests"), icon: Boxes, group: "requests" },
    { href: "/deliveries", label: t("shipmentTracking"), icon: Package, group: "requests" },
    // The open board is for people who can act on it. A requester has « Mes
    // demandes » for their own jobs and cannot bid on anyone's, so it is
    // offered once there is an application — an applicant may read it while
    // the file is reviewed (`JobBoard` says bidding opens on approval) — and
    // to a driver who is browsing as a requester.
    ...(application || hasDriverRole
      ? [{ href: "/expedion", label: t("browseJobs"), icon: PlusCircle, group: "account" as const }]
      : []),
    { ...messages, group: "account" },
    { ...profile, group: "account" },
    { ...driverEntry, group: "account" },
  ];

  /** `useApplicationNav` flips to Driver mode first for anyone who already
   * qualifies; user mode has its own entry, `driverEntry`, above. */
  const myApplication: NavItem = {
    href: "/carrier/application",
    label: t("myApplication"),
    icon: ClipboardList,
    onSelect: applicationNav,
  };

  /** « Mon dossier » while the file is not approved (suspended, refused,
   * deregistered, in review): the driver surfaces' dead end otherwise. */
  const needsApplication = !!application && application.status !== "approved";

  /** An approved carrier: bidding and earnings, not the posting tools it has
   * moved past — same split BottomNav.tsx already makes on mobile. */
  const carrierNavItems: NavItem[] = [
    home,
    { ...jobs, group: "work" },
    { href: "/carrier/offers", label: t("myOffers"), icon: HandCoins, group: "work" },
    { href: "/carrier/trips", label: t("myTrips"), icon: Route, group: "work" },
    { href: "/carrier/planner", label: t("planner"), icon: Navigation, group: "work" },
    { href: "/carrier/withdrawals", label: t("myEarnings"), icon: Wallet, group: "money" },
    ...(needsApplication ? [{ ...myApplication, group: "account" as const }] : []),
    { ...messages, group: "account" },
    { ...profile, group: "account" },
  ];

  /** A driver never bids or sees prices (roles_spec.md) — its second slot is
   * the run it is actually executing, on the driver surface. Trips is safe to
   * carry over from carrierNavItems: `/carrier/trips`' earnings tab is gated
   * on an owned `carriers` record (`requireOwnCarrier`), not the `carrier`
   * role, so a driver-only account sees the same 403 a driver already gets
   * from `/api/carrier/offers` rather than a price it must never see. */
  const driverNavItems: NavItem[] = [
    home,
    { ...jobs, group: "work" },
    { href: "/carrier/trips", label: t("myTrips"), icon: Route, group: "work" },
    { href: "/driver/shipments", label: t("deliveries"), icon: Truck, group: "work" },
    { href: "/carrier/planner", label: t("planner"), icon: Navigation, group: "work" },
    ...(needsApplication ? [{ ...myApplication, group: "account" as const }] : []),
    { ...messages, group: "account" },
    { ...profile, group: "account" },
  ];

  const navItems: NavItem[] = [
    ...(mode === "carrier"
      ? roles.includes("carrier")
        ? carrierNavItems
        : driverNavItems
      : userNavItems),
    // The way back in. The admin sidebar has "Back to App" at its foot, but
    // nothing pointed the other way, so an admin who left the panel had to
    // type the URL to return. Roles come from the session (customSession in
    // auth.ts reads user_roles per request), so this follows a revoked role
    // without a round trip of its own.
    ...(hasBackOffice
      ? [
          {
            href: modeLanding("admin", roles),
            label: t("adminPanel"),
            icon: Shield,
            // Marked out from the ordinary destinations: this one leaves the
            // app for the back office, and it is the only entry most people
            // will never see.
            accent: "destructive" as const,
          },
        ]
      : []),
  ];

  // While the session settles only Home is a link; the rest are held rows.
  const shownItems = navSettling ? navItems.slice(0, 1) : navItems;
  useNavPrefetch(mode === "admin" ? [] : shownItems.map((item) => item.href));

  // No sidebar, no flash of the wrong nav — just wait out the redirect above.
  if (mode === "admin") return <PageLoader />;


  return (
    <div 
      className="group/shell flex h-screen bg-background"
      {...chrome.rootProps}
      style={{
        '--loader-offset-mobile': '8.5rem',
        '--loader-offset-desktop': '7rem',
      } as React.CSSProperties}
    >
      <AppSidebar state={rail.state}>
        <AppSidebarHeader />

        <nav className={cn("flex-1 min-h-0 overflow-y-auto p-4 space-y-2", RAIL.gutter)}>
          {shownItems.map((item, index) => {
            // A heading where the group changes. The admin shortcut carries
            // none and follows the last group, so it never gets a stray one.
            const heading =
              item.group && item.group !== shownItems[index - 1]?.group
                ? tGroups(item.group)
                : null;
            const isActive =
              pathname === item.href ||
              (item.href !== "/home" && Boolean(pathname?.startsWith(item.href)));
            return (
              <Fragment key={item.href}>
                {heading && <SidebarHeading className="pt-3">{heading}</SidebarHeading>}
                <SidebarLink
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  active={isActive}
                  tone={item.accent ? ACCENT_CLASSES[item.accent] : undefined}
                  onSelect={item.onSelect}
                >
                  {item.badge && (
                    <span
                      className={cn(
                        "ml-auto bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                        RAIL.badge
                      )}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                  {item.status && (
                    <span
                      className={cn(
                        "ml-auto shrink-0 whitespace-nowrap rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold",
                        RAIL.srOnly
                      )}
                    >
                      {item.status}
                    </span>
                  )}
                </SidebarLink>
              </Fragment>
            );
          })}
          {navSettling &&
            Array.from({ length: SETTLING_ROWS }, (_, row) => <SidebarLinkSlot key={row} />)}
        </nav>
      </AppSidebar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <ChromeCollapse hidden={chrome.hidden}>
          <Header rail={rail} />
        </ChromeCollapse>

        {/* Content Area - Wrapper provides consistent padding.
            `relative` makes this the containing block for every absolutely
            positioned descendant. Without it an `sr-only` input (position:
            absolute) with no positioned ancestor escapes this scroller,
            stretches the document to wherever it sits, and a second, page-level
            scrollbar appears that slides the whole shell up over blank space. */}
        <main
          ref={chrome.mainRef}
          // `--pinned-bottom`: a row pinned inside this scroller (the request
          // form's actions) sticks to the edge of the *padded* box, so the
          // reserve is already counted; adding it again left a 78 px gap with
          // the form showing through (2.130.1).
          className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-[var(--bottom-bar-reserve)] [--pinned-bottom:0px] [--pinned-drop:var(--bottom-bar-reserve)] lg:pb-0"
          style={{ scrollbarGutter: "stable" }}
        >
          <div className="p-2 md:p-6">{children}</div>
        </main>

        {/* The bar of phones and tablets, on every page of this shell. It was
            hidden on `/listing/…`, a leftover of the goods-auction page whose
            bid bar sat there: with no sidebar below `lg`, the job page had no
            menu at all (STATUS K3, 2026-12-10). */}
        <BottomNav />
      </div>

      <DriverOnboardingDialog open={onboardingOpen} onOpenChange={setOnboardingOpen} />
      {/* A phone and an address are required to use the app (required_contact_spec.md). */}
      <RequiredContactDialog />
    </div>
  );
}

function Header({ rail }: { rail: SidebarRail }) {
  return (
    <header className={cn(CHROME_BAR, "sticky top-0 z-40")}>
      <div className="flex items-center justify-between px-2 md:px-6 py-2 h-12">
        {/* Mobile logo. Uses the shared lockup so the mark is present here too
            — this used to be a bare heading, which is why mobile showed the
            wordmark with no mark beside it.

            The release rides beside it. From `lg` the logo moves to the
            sidebar — as the mark alone when that is a rail — and this side
            keeps the sidebar's three-line button and the version. Below `md`
            the version is hidden
            — at 390px the logo, the driver actions and the utility trio
            already fill the row, and a version is the first thing that can go. */}
        <div className="flex items-center gap-3 shrink-0">
          <SidebarToggle rail={rail} />
          <div className="lg:hidden">
            <Link href="/" title="Expeditop">
              <BrandWordmark size={24} />
            </Link>
          </div>
          {/* The sidebar, where the switcher lives while it is expanded, does
              not exist on a phone and has no room for it as a rail — so a
              driver sitting in the wrong mode had no way to see, let alone
              change, which one they were in. Shown here whenever the sidebar
              is not showing it. */}
          <AccessSwitcher className={WHEN_RAIL.withBar[rail.state]} />
          <AppVersionLink className="hidden md:inline-flex" />
        </div>

        {/* Right Actions */}
        {/* The session's verbs first — post a request, and, for an approved
            driver, see the board — then the utility controls: language, theme,
            bell. That trio keeps its order and its adjacency because the same
            FR | EN control sits in the landing header and in the Expedion app,
            so someone crossing between the three surfaces finds it in the same
            place; the verbs arrive to the left of it, behind a rule, rather
            than splitting it up. How many of them there are is
            `HeaderQuickActions`' business, not this file's. Whose session
            this is closes the row, in the corner the client asked for. */}
        <div className="flex items-center gap-1 min-w-0 ml-auto">
          <HeaderQuickActions />
          <HeaderToolbox showAccess />
          <MessagesMenu href="/messages" />
          <NotificationBell />
          <HeaderAccount profileHref="/profile" />
        </div>
      </div>
    </header>
  );
}
