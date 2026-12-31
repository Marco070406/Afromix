import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Qui édite et qui héberge AfroMix, et comment nous contacter.",
};

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
