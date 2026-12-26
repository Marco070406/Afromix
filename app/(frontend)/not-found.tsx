"use client";

import Link from "next/link";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function NotFound() {
  const { tr } = useI18n();
  return (
    <div className="page flex min-h-[70vh] flex-col items-start justify-center">
      <h1 className="type-poster text-6xl text-white sm:text-8xl">{tr("Cette page n'est pas dans la tracklist", "This page isn't on the tracklist")}</h1>
      <p className="mt-5 max-w-[52ch] text-lg text-muted">
        {tr("Le lien est incomplet, ou la page a été retirée.", "The link is incomplete, or the page was removed.")}
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="inline-flex h-12 items-center rounded-full bg-brand-gradient px-6 font-semibold text-white active:scale-[0.97]">
          {tr("Retour à l'accueil", "Back to home")}
        </Link>
        <Link href="/explore" className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 font-semibold text-white hover:border-white/40 hover:bg-white/[0.06] active:scale-[0.97]">
          {tr("Explorer les mixes", "Explore mixes")}
        </Link>
      </div>
    </div>
  );
}
