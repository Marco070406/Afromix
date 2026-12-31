import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Les données qu'AfroMix utilise, pourquoi, combien de temps, et vos droits.",
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
