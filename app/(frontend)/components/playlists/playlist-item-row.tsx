"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, GripVertical, Music, Play, X } from "lucide-react";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import type { PlaylistItem } from "@/app/(frontend)/lib/api/playlists";
import { cn, formatDuration, genreLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface PlaylistItemRowProps {
  item: PlaylistItem;
  index: number;
  total: number;
  isOwner: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  isDragging: boolean;
  onPlay: () => void;
  onRemove: () => void;
  onMove: (to: number) => void;
  onDragStart: () => void;
  onDragEnter: () => void;
  onDragEnd: () => void;
}

const ACTION = "flex h-11 w-9 items-center justify-center rounded-lg text-muted hover:bg-white/[0.06] hover:text-white disabled:opacity-30";

export function PlaylistItemRow({
  item, index, total, isOwner, isCurrent, isPlaying, isDragging,
  onPlay, onRemove, onMove, onDragStart, onDragEnter, onDragEnd,
}: PlaylistItemRowProps) {
  const { tr, language } = useI18n();
  const content = item.mix ?? item.track;
  if (!content) return null;

  return (
    <li
      draggable={isOwner}
      onDragStart={(e) => {
        if (!isOwner) return;
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnter={onDragEnter}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      className={cn("group flex items-center gap-3 border-t border-line py-2 transition-opacity", isDragging && "opacity-40")}
    >
      <button
        type="button"
        onClick={onPlay}
        disabled={!content.audioUrl}
        aria-label={isPlaying ? tr(`Mettre en pause ${content.title}`, `Pause ${content.title}`) : tr(`Écouter ${content.title}`, `Play ${content.title}`)}
        className="relative flex h-11 w-8 flex-shrink-0 items-center justify-center text-white disabled:opacity-40"
      >
        {isCurrent ? <PlayingBars paused={!isPlaying} className="text-purple-300" /> : (
          <>
            <span className="text-sm text-muted tabular-nums group-focus-within:opacity-0 group-hover:opacity-0">{index + 1}</span>
            <Play aria-hidden className="absolute h-4 w-4 fill-current opacity-0 group-focus-within:opacity-100 group-hover:opacity-100" />
          </>
        )}
      </button>

      <span aria-hidden className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-3">
        {content.coverUrl
          ? <Image src={content.coverUrl} alt="" fill sizes="48px" className="object-cover" />
          : <Music className="h-4 w-4 text-subtle" />}
      </span>

      <div className="min-w-0 flex-1">
        {item.mix
          ? <Link href={`/mixes/${content.slug}`} className={cn("block truncate font-semibold underline-offset-4 hover:underline", isCurrent ? "text-purple-300" : "text-white")}>{content.title}</Link>
          : <p className={cn("truncate font-semibold", isCurrent ? "text-purple-300" : "text-white")}>{content.title}</p>}
        <p className="truncate text-sm text-muted">{content.artist.stageName}</p>
      </div>

      <span className="hidden w-32 flex-shrink-0 text-sm text-muted lg:block">{genreLabel(content.genre, language)}</span>
      <span className={cn("w-14 flex-shrink-0 text-right text-sm text-muted tabular-nums", isOwner && "hidden sm:block")}>
        {content.durationSec ? formatDuration(content.durationSec) : ""}
      </span>

      {isOwner && (
        <div className="flex flex-shrink-0 items-center reveal-on-hover">
          <button type="button" onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={tr(`Monter ${content.title}`, `Move ${content.title} up`)} className={ACTION}>
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onMove(index + 1)} disabled={index === total - 1} aria-label={tr(`Descendre ${content.title}`, `Move ${content.title} down`)} className={ACTION}>
            <ArrowDown className="h-4 w-4" />
          </button>
          <button type="button" onClick={onRemove} aria-label={tr(`Retirer ${content.title}`, `Remove ${content.title}`)} className={cn(ACTION, "hover:text-red-400")}>
            <X className="h-4 w-4" />
          </button>
          <GripVertical aria-hidden className="hidden h-4 w-4 cursor-grab text-subtle active:cursor-grabbing sm:block" />
        </div>
      )}
    </li>
  );
}
