"use client";

import { ArrowUpRight } from "lucide-react";
import type { ArtistDetail } from "@/types/api";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Accepte une adresse complète ou un simple pseudo, avec ou sans @. */
function profileUrl(value: string, base: string): string {
  return value.startsWith("http") ? value : `${base}${value.replace("@", "")}`;
}

function artistLinks(artist: ArtistDetail, websiteLabel: string): Array<{ label: string; href: string }> {
  return [
    { label: websiteLabel, href: artist.website },
    { label: "Instagram", href: artist.instagram && profileUrl(artist.instagram, "https://instagram.com/") },
    { label: "TikTok", href: artist.tiktok && profileUrl(artist.tiktok, "https://tiktok.com/@") },
    { label: "X", href: artist.twitter && profileUrl(artist.twitter, "https://twitter.com/") },
    { label: "YouTube", href: artist.youtube },
    { label: "SoundCloud", href: artist.soundcloud },
  ].filter((link): link is { label: string; href: string } => !!link.href);
}

/** Onglet À propos de la page d'un DJ. */
export function ArtistAbout({ artist }: { artist: ArtistDetail }) {
  const { tr } = useI18n();
  const links = artistLinks(artist, tr("Site web", "Website"));

  if (!artist.bio && links.length === 0) {
    return <p className="text-muted">{tr("Ce DJ n'a pas encore rempli sa présentation.", "This DJ hasn't written a bio yet.")}</p>;
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
      {artist.bio && (
        <div>
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{tr("Biographie", "Biography")}</h2>
          <p className="mt-3 max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-zinc-200">{artist.bio}</p>
        </div>
      )}
      {links.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-white">{tr("Ailleurs", "Elsewhere")}</h2>
          <ul className="mt-3 border-b border-line">
            {links.map((link) => (
              <li key={link.label} className="border-t border-line">
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="group flex min-h-12 items-center justify-between gap-3 font-medium text-zinc-200 hover:text-white">
                  {link.label}
                  <ArrowUpRight className="h-4 w-4 text-subtle transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
