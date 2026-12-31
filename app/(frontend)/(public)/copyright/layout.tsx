import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Droits d'auteur",
  description: "Comment demander le retrait d'un contenu qui utilise votre œuvre.",
};

export default function CopyrightLayout({ children }: { children: React.ReactNode }) {
  return children;
}
