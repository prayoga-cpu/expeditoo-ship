import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demander un transport",
  description:
    "Décrivez ce que vous transportez, d'où à où et quand. Vous créez votre compte au moment de publier ; publier une demande est gratuit.",
  alternates: { canonical: "/demande" },
};

export default function GuestRequestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
