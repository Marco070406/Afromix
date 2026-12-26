import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Bricolage_Grotesque } from "next/font/google";
import "./(frontend)/globals.css";
import { AfromixSymbol } from "./(frontend)/components/brand/afromix-logo";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["wdth", "opsz"] });

export const metadata: Metadata = {
  title: "Page introuvable · AfroMix",
  robots: { index: false },
};

// Adresses qui ne correspondent à aucune route : vrai statut 404, sans passer par loading.tsx.
// Hors du layout : pas de fournisseur de langue, le texte est donc dans les deux langues.
export default function GlobalNotFound() {
  return (
    <html lang="fr" className={`${geist.variable} ${bricolage.variable} h-full`}>
      <body className="h-full bg-bg text-white antialiased">
        <main className="page relative flex min-h-full flex-col items-start justify-center gap-6 overflow-hidden">
          <AfromixSymbol size={96} />
          <h1 className="type-poster text-6xl sm:text-8xl">Page introuvable</h1>
          <p className="max-w-[52ch] text-muted">
            Cette adresse n&apos;existe pas ou plus. <span lang="en">This page doesn&apos;t exist or has moved.</span>
          </p>
          <Link href="/" className="inline-flex h-12 items-center rounded-full bg-brand-gradient px-6 font-semibold text-white">
            Retour à l&apos;accueil / Home
          </Link>
        </main>
      </body>
    </html>
  );
}
