import type { Metadata } from "next";

// The page is a client component and cannot export `metadata` itself.
export const metadata: Metadata = {
  title: "Devenir transporteur",
  description:
    "Proposez votre prix sur des demandes de transport ouvertes, près des trajets que vous faites déjà. Dossier vérifié par une personne avant votre première offre.",
  alternates: { canonical: "/devenir-transporteur" },
};

export default function BecomeCarrierLayout({ children }: { children: React.ReactNode }) {
  return children;
}
