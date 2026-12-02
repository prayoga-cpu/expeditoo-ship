import type React from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import { PWAInstall } from "@/components/pwa/PWAInstall";
import { EnvBadge } from "@/components/EnvBadge";
import { getRequestLocale } from "@/i18n/request-locale";
import { appUrl } from "@/lib/app-url";
import { OG_BASE, SITE_DESCRIPTION } from "@/lib/seo/site";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});
const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});
// Landing surface only — the app UI stays on Plus Jakarta Sans.
const fontGeist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

// Search-console ownership tags, read from the environment so the token is the
// owner's to paste in Vercel (docs/specs/seo_aeo_geo_spec.md §6); absent, no tag.
const verification: NonNullable<Metadata["verification"]> = {
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
  ...(process.env.BING_SITE_VERIFICATION
    ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
    : {}),
};

export const metadata: Metadata = {
  // Resolves every relative URL below (canonical, Open Graph) to the real
  // origin. NOT a canonical here: a root canonical would be inherited by every
  // page that does not set its own, pointing them all at `/`.
  metadataBase: new URL(appUrl()),
  // French: the server renders French first (`<html lang>` below), and a tab
  // title is read before any toggle is. `template` is what a page's own
  // `title` is set into; a page that wants the whole line uses `absolute`.
  title: {
    default: "EXPEDITOP — Faites transporter vos objets en France et à l'étranger",
    template: "%s · EXPEDITOP",
  },
  description:
    "Publiez une demande de transport, comparez les offres des transporteurs, choisissez et suivez la livraison.",
  applicationName: "Expeditop",
  category: "transport",
  referrer: "origin-when-cross-origin",
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    ...OG_BASE,
    title: "EXPEDITOP — Le transport rapide et sécurisé au meilleur prix",
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "EXPEDITOP — Le transport rapide et sécurisé au meilleur prix",
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Expeditop",
  },
  // Declared, not left to the browser's /favicon.ico guess: a search engine
  // reads the favicon from the page's own `<link rel="icon">`, and asks for a
  // multiple of 48 px. The old file was 416 KB with two 256 px entries.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/favicon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  verification,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0052FF",
  // `<meta name="color-scheme" content="only light">`: no browser darkens the
  // page on its own before the stylesheet arrives (2.96.0 #29). Choosing Dark
  // in the app rewrites it (ThemeProvider → src/lib/theme.ts).
  colorScheme: "only light",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The language is settled on the server, before the first byte: the
  // visitor's own choice (cookie), else what their device asks for
  // (`Accept-Language`), else French. `lang` and the rendered copy therefore
  // agree from the first paint, with no French flash on an English device
  // (docs/specs/first_paint_language_spec.md).
  const locale = await getRequestLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      {/* Extensions such as Grammarly stamp their own attributes onto <body>
          before React hydrates, which reads as a mismatch. suppressHydration-
          Warning applies only to the element carrying it, so <html>'s copy —
          there for next-themes, which writes the theme class onto <html> —
          does not cover this. */}
      <body
        suppressHydrationWarning
        className={`${font.variable} ${fontGeist.variable} ${fontMono.variable} font-sans antialiased`}
      >
        <EnvBadge />
        <Providers locale={locale}>
          {children}
          <PWAInstall />
        </Providers>
      </body>
    </html>
  );
}
