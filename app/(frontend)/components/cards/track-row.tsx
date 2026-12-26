"use client";

import Link from "next/link";
import Image from "next/image";
import { Play, Heart, ListPlus, Music } from "lucide-react";
import type { TrackSummary } from "@/types/api";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { useLikedMixIds } from "@/app/(frontend)/hooks/use-liked-mix-ids";
import { useAddToPlaylist } from "@/app/(frontend)/providers/playlist-modal-provider";
import { formatDuration, genreLabel, cn } from "@/app/(frontend)/lib/utils";
import { trackToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface TrackRowProps {
  track: TrackSummary;
  index?: number;
  showArtist?: boolean;
  onTimestampClick?: (seconds: number) => void;
}

export function TrackRow({ track, index, showArtist = true }: TrackRowProps) {
  const { tr, language } = useI18n();
  const { play, track: currentTrack, isPlaying, togglePlay } = usePlayer();
  const { isLiked, toggleLike, isPending } = useLikedMixIds();
  const { openAddToPlaylist } = useAddToPlaylist();
  const liked = isLiked(track.id);
  const isCurrentTrack = currentTrack?.id === track.id;

  const handlePlay = () => {
    const pt = trackToPlayerTrack(track);
    if (!pt) return;
    if (isCurrentTrack) togglePlay();
    else play(pt);
  };

  return (
    <div className={cn(
      "group flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/[0.04] transition-colors",
      isCurrentTrack && "bg-white/[0.04]"
    )}>
      {/* Rang et bouton lecture */}
      <button
        type="button"
        onClick={handlePlay}
        className="relative flex h-10 w-8 flex-shrink-0 items-center justify-center text-white"
        aria-label={isCurrentTrack && isPlaying ? tr(`Mettre en pause ${track.title}`, `Pause ${track.title}`) : tr(`Écouter ${track.title}`, `Play ${track.title}`)}
      >
        {isCurrentTrack ? (
          <PlayingBars paused={!isPlaying} className="text-purple-300" />
        ) : (
          <>
            {index !== undefined && (
              <span className="text-sm text-subtle tabular-nums group-hover:opacity-0 group-focus-within:opacity-0">{index}</span>
            )}
            <Play className={cn("h-4 w-4 fill-current", index !== undefined && "absolute opacity-0 group-hover:opacity-100 group-focus-within:opacity-100")} />
          </>
        )}
      </button>

      {/* Cover */}
      <div className="relative h-10 w-10 rounded-lg overflow-hidden flex-shrink-0 bg-zinc-800">
        {track.coverUrl ? (
          <Image src={track.coverUrl} alt={track.title} fill className="object-cover" sizes="40px" />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-base">
            <Music className="h-4 w-4 text-purple-400" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-medium truncate", isCurrentTrack ? "text-purple-400" : "text-white")}>
          {track.title}
        </p>
        {showArtist && track.artist && (
          <Link href={`/artists/${track.artist.slug}`} className="text-xs text-subtle hover:text-zinc-300 truncate block transition-colors" onClick={(e) => e.stopPropagation()}>
            {track.artist.stageName}
          </Link>
        )}
      </div>

      {/* Genre */}
      <span className="hidden sm:block text-xs text-subtle">{genreLabel(track.genre, language)}</span>

      {/* Actions: Add to playlist & Like */}
      <div className="flex items-center gap-1 reveal-on-hover">
        <button
          onClick={(e) => {
            e.stopPropagation();
            openAddToPlaylist({
              id: track.id,
              type: "track",
              title: track.title,
              coverUrl: track.coverUrl,
              artistName: track.artist?.stageName,
            });
          }}
          className="hidden sm:block text-subtle hover:text-white p-2"
          aria-label={tr("Ajouter à une playlist", "Add to a playlist")}
          title={tr("Ajouter à une playlist", "Add to a playlist")}
        >
          <ListPlus className="h-4 w-4" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); toggleLike(track.id); }}
          disabled={isPending}
          className={cn("p-2", liked && "text-pink-500")}
          aria-pressed={liked}
          aria-label={tr(`J'aime ${track.title}`, `Like ${track.title}`)}
        >
          <Heart className={cn("h-4 w-4", liked ? "fill-current text-pink-500" : "text-subtle hover:text-pink-400")} />
        </button>
      </div>

      {/* Duration */}
      <span className="text-xs text-subtle tabular-nums w-10 text-right flex-shrink-0">
        {formatDuration(track.durationSec)}
      </span>
    </div>
  );
}
