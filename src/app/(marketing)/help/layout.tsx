import type { Metadata } from "next";

// The page is a client component and cannot export `metadata` itself. Without
// this it served the home page's title and no canonical — an indexable page
// that looked like a duplicate of `/` (2.106.0). Public since 2.122.1: it sat
// inside the app's shell (public_help_spec.md).
export const metadata: Metadata = {
  title: "Aide et questions fréquentes",
  description:
    "Suivre un transport, publier une demande, annuler, contacter un transporteur, payer : les réponses aux questions courantes, et comment écrire à l'équipe.",
  alternates: { canonical: "/help" },
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
