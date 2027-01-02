import { appUrl, mailbox } from "@/lib/app-url";

/**
 * What the site says about itself to search engines, answer engines and
 * language models — one place, so the sitemap, `robots.txt`, `llms.txt`, the
 * JSON-LD and the page metadata cannot disagree (docs/specs/seo_aeo_geo_spec.md).
 *
 * Wording stays inside what the product does: the home page's own claims
 * (`marketing.hero`, `marketing.faq`), nothing the catalogue does not already
 * promise. The repo's standing note is that marketing copy oversells; a
 * structured-data block that oversells is read by machines that repeat it.
 */
export const SITE_NAME = "EXPEDITOP";

export const SITE_TAGLINE = "Le transport rapide et sécurisé au meilleur prix";

export const SITE_DESCRIPTION =
  "Dites ce que vous transportez et où : des transporteurs vous envoient leurs offres. Vous choisissez, vous payez à l'acceptation. En France et à l'étranger.";

/** The one-sentence definition an answer engine should be able to quote. */
export const SITE_DEFINITION =
  "EXPEDITOP est une plateforme française de mise en relation pour le transport d'objets, de meubles et de déménagements, en France et à l'étranger : le client publie une demande gratuitement, des transporteurs contrôlés envoient leur prix, et il ne paie qu'en acceptant une offre.";

export const siteOrigin = () => appUrl();
export const absoluteUrl = (path = "/") => `${siteOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
export const supportEmail = () => mailbox("support");

/** Pages that exist for a visitor with no account, and may be indexed. */
export const PUBLIC_PAGES = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
  { path: "/transport", changeFrequency: "daily", priority: 0.8 },
  { path: "/calcul-volume-demenagement", changeFrequency: "monthly", priority: 0.8 },
  { path: "/inventaire-demenagement", changeFrequency: "monthly", priority: 0.8 },
  { path: "/calcul-metre-plancher", changeFrequency: "monthly", priority: 0.8 },
  { path: "/calcul-poids-volumetrique", changeFrequency: "monthly", priority: 0.8 },
  { path: "/etiquettes-carton-demenagement", changeFrequency: "monthly", priority: 0.8 },
  { path: "/outils-gratuits", changeFrequency: "monthly", priority: 0.7 },
  { path: "/devenir-transporteur", changeFrequency: "monthly", priority: 0.7 },
  { path: "/verification", changeFrequency: "monthly", priority: 0.7 },
  { path: "/auction-houses", changeFrequency: "monthly", priority: 0.6 },
  { path: "/help", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5 },
  { path: "/changelog", changeFrequency: "weekly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/legal-notice", changeFrequency: "yearly", priority: 0.3 },
] as const;

/**
 * Behind a session, or about one person's account: nothing a search result
 * should send a stranger to. The proxy already bounces most of these to
 * sign-in; `robots.txt` stops a crawler spending its budget finding out.
 */
export const PRIVATE_PATHS = [
  "/api/",
  "/admin",
  "/home",
  "/profile",
  "/settings",
  "/messages",
  "/deliveries",
  "/expedion",
  "/notifications",
  "/carrier",
  "/driver",
  "/create",
  "/listing/",
  "/signin",
  "/signup",
  "/verify-email",
  "/welcome",
  "/confirm/",
] as const;

/**
 * Crawlers that feed answer engines and assistants. Allowed on purpose: being
 * quoted correctly is the point (GEO), and the public pages hold nothing that
 * is not already on the home page. Training-only crawlers are included too —
 * say so in the spec if the owner ever wants them off.
 */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
] as const;

/**
 * The Open Graph fields every page shares. A page that sets its own
 * `openGraph` REPLACES the root's object (Next merges metadata one key deep),
 * so it spreads this and adds what is its own — otherwise `og:locale`,
 * `og:site_name` and `og:type` vanish from exactly the pages people share.
 */
export const OG_BASE = {
  type: "website" as const,
  siteName: SITE_NAME,
  locale: "fr_FR",
  alternateLocale: ["en_GB"],
  // Named, not left to the `opengraph-image` file convention: that file's
  // image is attached to the segment's own metadata and is dropped by a page
  // that sets `openGraph` itself — the home page, the one people share.
  images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
};
