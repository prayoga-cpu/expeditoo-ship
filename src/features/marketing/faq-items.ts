// A plain module, not the client component's: the home page's server half reads
// the same list to write its FAQPage structured data (docs/specs/seo_aeo_geo_spec.md §4).
/**
 * Six questions, answered from what the app does. Four are `/help`'s own
 * (`help.faq.*`), word for word, so the two pages cannot drift apart; two are
 * the landing's, for people who have not signed up yet: what it costs and
 * who the carriers are (landing_2026_11_spec.md §3).
 */
export const FAQ_ITEMS = [
  { source: "help", key: "q2" },
  { source: "landing", key: "cost" },
  { source: "landing", key: "carriers" },
  { source: "help", key: "q5" },
  { source: "help", key: "q3" },
  { source: "help", key: "q1" },
] as const;

/**
 * The public help centre prints the same six and the one the home page leaves
 * out — how to reach a carrier — so `/help` answers everything the home page
 * does and the app's five (public_help_spec.md §2).
 */
export const HELP_CENTRE_ITEMS = [
  ...FAQ_ITEMS.slice(0, 5),
  { source: "help", key: "q4" },
  FAQ_ITEMS[5],
] as const;
