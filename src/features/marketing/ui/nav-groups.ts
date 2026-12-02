/**
 * The marketing site's navigation, grouped once (2.105.0). The bar shows three
 * dropdowns and the burger menu shows the same three lists, so the two cannot
 * drift: before, the bar listed four loose links and the menu had its own
 * flat list, and every new page (the guides, the routes) meant deciding twice
 * where it went. Keys are in `marketing.navbar`.
 *
 * Every `href` must have a page behind it, and every `/#…` one a section the
 * home page renders (`LandingMenu.test.tsx`, `landing-anchors.test.tsx`).
 */
export const NAV_GROUPS = [
  {
    key: "groupSend",
    links: [
      { key: "request", href: "/create" },
      { key: "howItWorks", href: "/#how" },
      { key: "recent", href: "/#recent" },
      { key: "routes", href: "/transport" },
      { key: "auctionHouses", href: "/auction-houses" },
    ],
  },
  {
    key: "groupCarry",
    links: [
      // The way in is the application page, signed in or not (a visitor is
      // sent to sign in and back); « Transporteurs » is the home section.
      { key: "becomeCarrier", href: "/carrier/application" },
      { key: "carriers", href: "/#carriers" },
      { key: "verification", href: "/verification" },
      { key: "carrierGuide", href: "/blog/devenir-transporteur-occasionnel" },
    ],
  },
  {
    key: "groupResources",
    links: [
      { key: "blog", href: "/blog" },
      { key: "help", href: "/help" },
      { key: "changelog", href: "/changelog" },
      { key: "contact", href: "/contact" },
    ],
  },
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];
