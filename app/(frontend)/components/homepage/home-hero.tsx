"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Music, Pause, Play } from "lucide-react";
import type { MixSummary } from "@/types/api";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Waveform, useTrackWaveform } from "@/app/(frontend)/components/player/waveform";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { mixToPlayerTrack, playable } from "@/app/(frontend)/lib/player-track";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { countryName, formatDuration, genreLabel, playsLabel } from "@/app/(frontend)/lib/utils";

interface HomeHeroProps {
  mix: MixSummary;
  /** Classement complet : il devient la file d'attente quand on lance le mix */
  queue: MixSummary[];
}

/** Ouverture de l'accueil : le mix n°1 en affiche, avec sa vraie forme d'onde à jouer. */
export function HomeHero({ mix, queue }: HomeHeroProps) {
  const { t, tr, language } = useI18n();
  const { track, isPlaying, currentTime, duration, play, seek, resume, togglePlay } = usePlayer();
  const [coverErr, setCoverErr] = useState(false);
  const playerTrack = mixToPlayerTrack(mix);
  const waveform = useTrackWaveform(playerTrack);
  const isCurrent = track?.id === mix.id;
  const totalSec = (isCurrent && duration) || mix.durationSec || 0;

  const start = (sec?: number) => {
    if (!playerTrack) return;
    const tracks = playable(queue.map(mixToPlayerTrack));
    play(playerTrack, tracks.length > 0 ? tracks : [playerTrack], sec);
  };

  const seekOrStart = (sec: number) => {
    if (!isCurrent) return start(sec);
    seek(sec);
    if (!isPlaying) resume();
  };

  const origin = [
    genreLabel(mix.genre, language),
    mix.artist.country ? countryName(mix.artist.country, language) : null,
  ].filter(Boolean).join(", ");
  const playing = isCurrent && isPlaying;

  return (
    <section aria-label={tr("Mix numéro un cette semaine", "Number one mix this week")}>
      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-sm font-medium text-gold sm:text-base">
            {tr("Numéro 1 cette semaine", "Number 1 this week")}
          </p>
          <h1 className="type-poster line-clamp-3 break-words pb-1 text-[clamp(3.5rem,10.5vw,9rem)] text-white">
            <Link href={`/mixes/${mix.slug}`}>{mix.title}</Link>
          </h1>
          <p className="mt-4 text-base text-muted sm:text-lg">
            <Link href={`/artists/${mix.artist.slug}`} className="font-semibold text-white underline-offset-4 hover:underline">
              {mix.artist.stageName}
            </Link>
            , {origin}
          </p>
        </div>

        <Link
          href={`/mixes/${mix.slug}`}
          tabIndex={-1}
          aria-hidden
          className="relative aspect-square w-40 flex-shrink-0 overflow-hidden rounded-2xl bg-surface-2 sm:w-56 lg:w-72"
        >
          {mix.coverUrl && !coverErr ? (
            <Image src={mix.coverUrl} alt="" fill priority sizes="(max-width: 640px) 160px, 288px" className="object-cover" onError={() => setCoverErr(true)} />
          ) : (
            <span className="flex h-full w-full items-center justify-center"><Music className="h-12 w-12 text-subtle" /></span>
          )}
        </Link>
      </div>

      {/* Hauteur réservée dès le départ : pas de saut quand la forme d'onde arrive */}
      {(waveform.length > 0 || playerTrack) && totalSec > 0 && (
        <div className="mt-8 h-24 sm:h-36 lg:h-44">
          {waveform.length > 0 && (
            <Waveform
              key={mix.id}
              values={waveform}
              currentTime={isCurrent ? currentTime : 0}
              duration={totalSec}
              onSeek={seekOrStart}
              idle={!isCurrent}
              grow
              pitch={8}
              className="h-full w-full"
            />
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button size="lg" onClick={() => (isCurrent ? togglePlay() : start())} disabled={!playerTrack}>
          {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
          {playing ? tr("Mettre en pause", "Pause") : t("btn.listenNow")}
        </Button>
        <p className="text-sm text-muted tabular-nums">
          {mix.durationSec ? `${formatDuration(mix.durationSec)}, ` : ""}
          {playsLabel(mix.playCount, language)}
        </p>
        {waveform.length > 0 && !isCurrent && (
          <p className="hidden text-sm text-subtle md:block">
            {tr("Cliquez n'importe où dans la forme d'onde pour écouter à cet instant.", "Click anywhere on the waveform to play from that moment.")}
          </p>
        )}
      </div>
    </section>
  );
}

export function HomeHeroSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="flex-1 space-y-4">
          <div className="h-16 w-full max-w-2xl rounded-2xl bg-surface sm:h-28" />
          <div className="h-16 w-3/5 max-w-xl rounded-2xl bg-surface sm:h-28" />
        </div>
        <div className="aspect-square w-40 rounded-2xl bg-surface sm:w-56 lg:w-72" />
      </div>
      <div className="mt-8 h-24 rounded-2xl bg-surface sm:h-36 lg:h-44" />
    </div>
  );
}
