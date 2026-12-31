import type { Metadata, Viewport } from "next";
import { Geist, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "./components/layout/sidebar";
import { Header } from "./components/layout/header";
import { PlayerBar } from "./components/player/player-bar";
import { BottomNav } from "./components/layout/bottom-nav";
import { SplashScreen } from "./components/brand/splash-screen";
import { PwaInit } from "./components/pwa/install-app-button";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
// Axe « wdth » : titres condensés d'affiche ; « opsz » : dessin adapté à la taille
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["wdth", "opsz"] });

export const metadata: Metadata = {
  // Base des adresses d'images et d'aperçus de partage
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://afromix.vercel.app"),
  title: { default: "AfroMix — Streaming musical africain", template: "%s · AfroMix" },
  description: "La plateforme des DJs et artistes africains. Découvrez les meilleurs mixes Afrobeats, Amapiano, Afro House et plus encore.",
  keywords: ["afrobeats", "amapiano", "afro house", "DJ", "streaming", "africain", "musique"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "AfroMix",
    title: "AfroMix — Streaming musical africain",
    description: "La plateforme des DJs et artistes africains.",
  },
  twitter: { card: "summary_large_image" },
  // Application installable (PWA) : manifeste statique dans public/
  applicationName: "AfroMix",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "AfroMix",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090E",
};

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${geist.variable} ${bricolage.variable} h-full`} suppressHydrationWarning>
      <body className="h-full bg-bg text-white antialiased overflow-x-hidden" suppressHydrationWarning>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
        >
          Aller au contenu / Skip to content
        </a>
        <SplashScreen />
        <PwaInit />
        <Providers>
          <div className="flex h-full min-h-0">
            {/* Sidebar desktop */}
            <Sidebar />

            {/* Main content + player stacked vertically */}
            <div className="flex flex-col flex-1 min-w-0 min-h-0 h-full">
              <Header />
              {/* « relative » : sans lui, les textes masqués (sr-only) des pages allongent le document et ajoutent un défilement vide */}
              <main id="contenu" tabIndex={-1} className="relative outline-none flex-1 min-h-0 overflow-y-auto overflow-x-hidden min-w-0 pb-[calc(var(--bottom-nav-h)+var(--player-h)+1rem)]">
                {children}
              </main>

              {/* Player & nav are in-flow, stacked below main */}
              <PlayerBar />
              <BottomNav />
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
