import type { Metadata } from "next";

// The page is a client component and cannot export `metadata` itself. The
// title is the page's own heading (`marketing.*.title`), set into the root
// layout's `%s · EXPEDITOP` template.
export const metadata: Metadata = {
  title: "Pour les maisons de vente et leurs acheteurs",
  // Its own canonical: the root layout sets none, so a page that did not would have none.
  alternates: { canonical: "/auction-houses" },
};

export default function AuctionHousesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
