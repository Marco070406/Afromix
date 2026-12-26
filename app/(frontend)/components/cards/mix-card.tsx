"use client";

import Link from "next/link";
import Image from "next/image";
import { Play, Heart, ListPlus, Music } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { MixSummary } from "@/types/api";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { useLikedMixIds } from "@/app/(frontend)/hooks/use-liked-mix-ids";
import { useAddToPlaylist } from "@/app/(frontend)/providers/playlist-modal-provider";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import { formatDuration, genreLabel, cn, playsLabel } from "@/app/(frontend)/lib/utils";
import { mixToPlayerTrack, playable } from "@/app/(frontend)/lib/player-track";

interface MixCardProps {
  mix: MixSummary;
  queue?: MixSummary[];
  /** Rang dans un classement, affiché en grand sous la pochette */
  rank?: number;
  showArtist?: boolean;
  /** @deprecated - kept for API compat but the global hook is the source of truth */
  isLiked?: boolean;
}

export function MixCard({ mix, queue, rank, showArtist = true }: MixCardProps) {
  const { user } = useAuth();
  const { play, track: currentTrack, isPlaying, togglePlay } = usePlayer();
  const { t, tr, language } = useI18n();
  const { isLiked, toggleLike, isPending } = useLikedMixIds();
  const { openAddToPlaylist } = useAddToPlaylist();
  const [coverErr, setCoverErr] = useState(false);

  const liked = isLiked(mix.id);
  const isCurrentTrack = currentTrack?.id === mix.id;

  const handlePlay = () => {
    const playerTrack = mixToPlayerTrack(mix);
    if (!playerTrack) {
      toast.error(t("player.unavailable"));
      return;
    }
    if (isCurrentTrack) {
      togglePlay();
    } else {
      const playerQueue = playable((queue ?? [mix]).map(mixToPlayerTrack));
      play(playerTrack, playerQueue);
    }
  };

  const handleLike = () => {
    if (!user) { toast.error(t("player.loginToLike")); return; }
    if (!isPending) toggleLike(mix.id);
  };

  const playing = isCurrentTrack && isPlaying;

  return (
    <article className="group relative flex min-w-0 flex-col gap-3">
      <div className="relative">
        <Link href={`/mixes/${mix.slug}`} tabIndex={-1} aria-hidden className="block">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-surface-2">
            {mix.coverUrl && !coverErr ? (
              <Image
                src={mix.coverUrl}
                alt=""
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                onError={() => setCoverErr(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-surface-3">
                <Music className="h-10 w-10 text-subtle" />
              </div>
            )}
          </div>
        </Link>
        {/* Bouton frère du lien (jamais imbriqué) : toujours visible au doigt, révélé à la souris */}
        <button
          type="button"
          onClick={handlePlay}
          className={cn(
            "absolute bottom-2.5 right-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-brand-gradient text-white shadow-lg shadow-black/50 hover:scale-[1.06] active:scale-[0.94]",
            !isCurrentTrack && "reveal-on-hover"
          )}
          aria-label={playing ? tr(`Mettre en pause ${mix.title}`, `Pause ${mix.title}`) : tr(`Écouter ${mix.title}`, `Play ${mix.title}`)}
        >
          {playing ? <PlayingBars /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
        </button>
      </div>

      <div className="flex min-w-0 gap-3">
        {rank !== undefined && (
          <span aria-label={tr(`Rang ${rank}`, `Rank ${rank}`)} className="type-poster flex-shrink-0 text-5xl text-white/90 tabular-nums">
            {rank}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <Link
            href={`/mixes/${mix.slug}`}
            className={cn("line-clamp-2 min-h-6 text-sm font-semibold leading-6 hover:underline underline-offset-2", isCurrentTrack ? "text-purple-300" : "text-white")}
          >
            {mix.title}
          </Link>
          {showArtist && mix.artist && (
            <Link href={`/artists/${mix.artist.slug}`} className="block truncate text-sm leading-6 text-muted hover:text-white">
              {mix.artist.stageName}
            </Link>
          )}
          <p className="text-xs text-subtle tabular-nums">
            {genreLabel(mix.genre, language)}
            {mix.durationSec ? `, ${formatDuration(mix.durationSec)}` : ""}
          </p>
          <p className="truncate text-xs text-subtle tabular-nums">
            {playsLabel(mix.playCount, language)}
          </p>
        </div>

        <div className="-mr-1.5 flex flex-shrink-0 flex-col">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex h-8 w-8 items-center justify-center rounded-full active:scale-90", liked ? "text-brand-2" : "text-subtle hover:text-white")}
            aria-pressed={liked}
            aria-label={tr(`J'aime ${mix.title}`, `Like ${mix.title}`)}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-current")} />
          </button>
          <button
            type="button"
            onClick={() => openAddToPlaylist({
              id: mix.id, type: "mix", title: mix.title, coverUrl: mix.coverUrl, artistName: mix.artist?.stageName,
            })}
            className="reveal-on-hover flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:text-white"
            aria-label={tr(`Ajouter ${mix.title} à une playlist`, `Add ${mix.title} to a playlist`)}
            title={tr("Ajouter à une playlist", "Add to a playlist")}
          >
            <ListPlus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
