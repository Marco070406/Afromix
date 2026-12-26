"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Headphones, Play } from "lucide-react";
import type { ArtistSummary } from "@/types/api";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { VerifiedBadge } from "@/app/(frontend)/components/ui/verified-badge";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { cn, countryName, playsLabel } from "@/app/(frontend)/lib/utils";
import { topMixToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface TopMonthlyDjsProps {
  artists: ArtistSummary[];
  isLoading?: boolean;
}

const TOP_SIZE = 5;

function DjRow({ artist, rank }: { artist: ArtistSummary; rank: number }) {
  const { tr, language } = useI18n();
  const { play, track, isPlaying, togglePlay } = usePlayer();
  const [imgErr, setImgErr] = useState(false);
  const mixTrack = topMixToPlayerTrack(artist);
  const isCurrent = !!mixTrack && track?.id === mixTrack.id;
  const playing = isCurrent && isPlaying;

  return (
    <li className="group flex items-center gap-3 border-t border-line py-4 last:border-b sm:gap-6">
      <span
        className={cn("type-poster w-9 flex-shrink-0 text-6xl tabular-nums sm:w-16 sm:text-8xl", rank === 1 ? "text-gold" : "text-white/85")}
      >
        {rank}
      </span>
      <Link
        href={`/artists/${artist.slug}`}
        tabIndex={-1}
        aria-hidden
        className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-full bg-surface-3 sm:h-20 sm:w-20"
      >
        {artist.avatarUrl && !imgErr ? (
          <Image src={artist.avatarUrl} alt="" fill sizes="80px" className="object-cover" onError={() => setImgErr(true)} />
        ) : (
          <span className="flex h-full w-full items-center justify-center"><Headphones className="h-6 w-6 text-subtle" /></span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1.5 text-lg font-bold text-white sm:text-2xl">
          <Link href={`/artists/${artist.slug}`} className="truncate underline-offset-4 hover:underline">{artist.stageName}</Link>
          {artist.verified && <VerifiedBadge className="text-base" />}
        </h3>
        <p className="truncate text-sm text-muted tabular-nums">
          {playsLabel(artist.monthlyPlays ?? 0, language)}
          {artist.country && <span className="hidden sm:inline">, {countryName(artist.country, language)}</span>}
        </p>
      </div>
      {artist.topMix && (
        <Link href={`/mixes/${artist.topMix.slug}`} className="hidden w-1/3 truncate text-right text-sm text-muted hover:text-white md:block">
          {artist.topMix.title}
        </Link>
      )}
      {mixTrack && (
        <button
          type="button"
          onClick={() => (isCurrent ? togglePlay() : play(mixTrack))}
          aria-label={playing ? tr(`Mettre en pause ${mixTrack.title}`, `Pause ${mixTrack.title}`) : tr(`Écouter ${mixTrack.title}`, `Play ${mixTrack.title}`)}
          className={cn(
            "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-white active:scale-[0.94]",
            isCurrent ? "bg-brand-gradient" : "border border-line-strong hover:border-white/40 hover:bg-white/[0.06]"
          )}
        >
          {playing ? <PlayingBars /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>
      )}
    </li>
  );
}

/** Classement du mois : cinq lignes, grands chiffres, la première place en or. */
export function TopMonthlyDjs({ artists, isLoading }: TopMonthlyDjsProps) {
  const { tr } = useI18n();
  const top = artists.slice(0, TOP_SIZE);
  if (!isLoading && top.length === 0) return null;

  return (
    <section>
      <SectionHeader
        title={tr("Les DJ les plus écoutés ce mois-ci", "Most played DJs this month")}
        href="/trending"
        linkText={tr("Tout le classement", "Full chart")}
      />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: TOP_SIZE }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <ol>{top.map((artist, i) => <DjRow key={artist.id} artist={artist} rank={i + 1} />)}</ol>
      )}
    </section>
  );
}
