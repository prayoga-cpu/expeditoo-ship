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
      { key: "carriers", href: "/devenir-transporteur" },
      { key: "verification", href: "/verification" },
      { key: "carrierGuide", href: "/blog/devenir-transporteur-occasionnel" },
    ],
  },
  {
    key: "groupResources",
    links: [
      { key: "tools", href: "/outils-gratuits" },
      { key: "volume", href: "/calcul-volume-demenagement" },
      { key: "blog", href: "/blog" },
      { key: "help", href: "/help" },
      { key: "changelog", href: "/changelog" },
      { key: "contact", href: "/contact" },
    ],
  },
] as const;

/**
 * « Devenir transporteur » stands apart from the groups (2.107.0, the owner:
 * « separate or highlight different the become driver as a button on navbar
 * no need to dropdown »): a highlighted link in the bar, the first line of the
 * burger's « Carry » list. The way in is the application page, signed in or
 * not (a visitor is sent to sign in and back).
 */
export const NAV_CARRIER_CTA = { key: "becomeCarrier", href: "/carrier/application" } as const;

export type NavGroup = (typeof NAV_GROUPS)[number];
