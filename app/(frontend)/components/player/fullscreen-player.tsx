"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  Heart,
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ListMusic,
  ListOrdered,
  AudioLines,
  ListPlus,
  Music,
  Disc3,
} from "lucide-react";
import { motion, AnimatePresence, MotionConfig, useDragControls } from "framer-motion";
import { ProgressSlider } from "@/app/(frontend)/components/player/progress-slider";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import { useDialogFocus } from "@/app/(frontend)/hooks/use-dialog-focus";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { formatDuration, cn } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { useQuery } from "@tanstack/react-query";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { MixTracklist, useCurrentTracklistEntry } from "@/app/(frontend)/components/player/mix-tracklist";
import { Waveform } from "@/app/(frontend)/components/player/waveform";

interface FullscreenPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  liked: boolean;
  onToggleLike: () => void;
  onAddToPlaylist?: () => void;
}

export function FullscreenPlayer({
  isOpen,
  onClose,
  liked,
  onToggleLike,
  onAddToPlaylist,
}: FullscreenPlayerProps) {
  const { tr } = useI18n();
  const {
    track, queue, queueIndex, isPlaying, isLoading,
    currentTime, duration, volume, isMuted, isShuffled, repeatMode,
    togglePlay, seek, setVolume, toggleMute, next, prev,
    toggleShuffle, cycleRepeat, play,
  } = usePlayer();

  const [activeTab, setActiveTab] = useState<"player" | "queue" | "tracklist">("player");
  const [artworkErr, setArtworkErr] = useState(false);
  const [bgErr, setBgErr] = useState(false);
  const dragControls = useDragControls();
  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen && !!track, onClose);

  // Détail du mix en cours (même cache que sa page) : sa tracklist alimente l'onglet dédié
  const isMix = track?.type === "mix";
  const { data: mixData } = useQuery({
    queryKey: ["mix", track?.slug],
    queryFn: () => mixesApi.getBySlug(track!.slug),
    enabled: isOpen && isMix,
    staleTime: 5 * 60 * 1000,
  });
  const mixDetail = isMix && mixData?.data?.id === track?.id ? mixData.data : undefined;
  const hasTracklist = (mixDetail?.tracklist.length ?? 0) > 0;
  const nowInMix = useCurrentTracklistEntry(mixDetail);
  const tab = activeTab === "tracklist" && !hasTracklist ? "player" : activeTab;

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!track) return null;

  return (
    <MotionConfig reducedMotion="user">
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={tr("Lecteur plein écran", "Fullscreen player")}
          tabIndex={-1}
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          drag="y"
          // Seule la poignée fait glisser : le contenu garde son défilement
          dragListener={false}
          dragControls={dragControls}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.7 }}
          onDragEnd={(_e, info) => {
            if (info.offset.y > 100 || info.velocity.y > 400) {
              onClose();
            }
          }}
          className="fixed inset-0 z-[100] flex flex-col bg-bg text-white overflow-hidden outline-none"
        >
          {/* Halo discret aux couleurs de la pochette */}
          {track.coverUrl && !bgErr && (
            <div aria-hidden className="absolute inset-0 pointer-events-none opacity-20 blur-3xl scale-125">
              <Image src={track.coverUrl} alt="" fill sizes="64px" className="object-cover" onError={() => setBgErr(true)} />
            </div>
          )}

          <div
            aria-hidden
            onPointerDown={(e) => dragControls.start(e)}
            className="sm:hidden relative z-20 flex h-6 flex-shrink-0 cursor-grab touch-none items-end justify-center active:cursor-grabbing"
          >
            <span className="h-1 w-12 rounded-full bg-white/30" />
          </div>

          {/* Top navigation bar */}
          <div className="relative z-10 flex items-center justify-between px-4 py-3 sm:px-6">
            <button
              onClick={onClose}
              className="h-10 w-10 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
              aria-label={tr("Réduire", "Minimise")}
            >
              <ChevronDown className="h-6 w-6" />
            </button>

            <p className="text-sm font-medium text-muted">{tr("En cours de lecture", "Now playing")}</p>

            <div className="flex items-center gap-2">
              {hasTracklist && (
                <button
                  onClick={() => setActiveTab(tab === "tracklist" ? "player" : "tracklist")}
                  className={cn(
                    "h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-medium transition-colors border",
                    tab === "tracklist"
                      ? "bg-white text-black border-transparent"
                      : "bg-white/[0.08] border-transparent text-zinc-300 hover:text-white"
                  )}
                  aria-label="Tracklist"
                  aria-pressed={tab === "tracklist"}
                >
                  <ListOrdered className="h-4 w-4" />
                  <span className="hidden sm:inline">Tracklist</span>
                </button>
              )}
              <button
                onClick={() => setActiveTab(tab === "queue" ? "player" : "queue")}
                className={cn(
                  "h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-medium transition-colors border",
                  tab === "queue"
                    ? "bg-white text-black border-transparent"
                    : "bg-white/[0.08] border-transparent text-zinc-300 hover:text-white"
                )}
                aria-label={tr("File d'attente", "Queue")}
                aria-pressed={tab === "queue"}
              >
                <ListMusic className="h-4 w-4" />
                <span className="hidden sm:inline">{tr("File", "Queue")}</span>
                {queue.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[11px]">
                    {queue.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="relative z-10 flex-1 overflow-y-auto px-6 py-6 flex flex-col items-center max-w-2xl mx-auto w-full">
            {tab === "tracklist" && mixDetail ? (
              <div className="w-full h-full flex flex-col">
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] mb-4">
                  <h3 className="text-2xl font-extrabold text-white">Tracklist ({mixDetail.tracklist.length})</h3>
                  <button onClick={() => setActiveTab("player")} className="text-sm text-purple-300 underline underline-offset-4">
                    {tr("Retour au player", "Back to player")}
                  </button>
                </div>
                <MixTracklist mix={mixDetail} followCurrent className="" />
              </div>
            ) : tab === "player" ? (
              <div className="w-full flex flex-col items-center justify-center gap-6 min-h-full">
                {/* Artwork */}
                <div className="relative aspect-square w-[min(100%,38dvh)] flex-shrink-0 rounded-2xl overflow-hidden bg-surface-2 shadow-2xl shadow-black/60">
                  {track.coverUrl && !artworkErr ? (
                    <Image
                      src={track.coverUrl}
                      alt={track.title}
                      fill
                      className={cn(
                        "object-cover transition-transform duration-700",
                        isPlaying ? "scale-100" : "scale-95 opacity-90"
                      )}
                      sizes="(max-width: 640px) 256px, (max-width: 768px) 320px, 384px"
                      priority
                      onError={() => setArtworkErr(true)}
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center bg-surface-3">
                      <Disc3 className={cn("h-24 w-24 text-white/40", isPlaying && "animate-spin-slow")} />
                    </div>
                  )}

                </div>

                {/* Track Details & Like */}
                <div className="w-full flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/mixes/${track.slug}`}
                      onClick={onClose}
                      className="type-poster line-clamp-2 pb-1 text-4xl sm:text-6xl text-white"
                    >
                      {track.title}
                    </Link>
                    {track.artist && (
                      <Link
                        href={`/artists/${track.artist.slug}`}
                        onClick={onClose}
                        className="mt-1 block truncate text-base text-muted hover:text-white sm:text-lg"
                      >
                        {track.artist.stageName}
                      </Link>
                    )}
                    {nowInMix && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("tracklist")}
                        className="mt-2 flex items-center gap-1.5 text-xs text-purple-300 hover:text-purple-200 max-w-full"
                        aria-label={tr("Voir la tracklist", "Show tracklist")}
                      >
                        <AudioLines className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                        <span className="truncate">
                          {tr("En cours", "Now")} : {nowInMix.title} — {nowInMix.artist.stageName}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {onAddToPlaylist && (
                      <button
                        onClick={onAddToPlaylist}
                        className="h-12 w-12 rounded-full flex items-center justify-center transition text-zinc-400 hover:text-purple-300 bg-white/[0.06] hover:bg-white/[0.10]"
                        aria-label={tr("Ajouter à une playlist", "Add to a playlist")}
                        title={tr("Ajouter à une playlist", "Add to a playlist")}
                      >
                        <ListPlus className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      onClick={onToggleLike}
                      className={cn(
                        "h-12 w-12 rounded-full flex items-center justify-center transition",
                        liked
                          ? "text-pink-500 bg-pink-500/10 scale-105"
                          : "text-zinc-400 hover:text-pink-400 bg-white/[0.06] hover:bg-white/[0.10]"
                      )}
                      aria-label={liked ? tr("Retirer des favoris", "Remove from favourites") : tr("Ajouter aux favoris", "Add to favourites")}
                    >
                      <Heart className={cn("h-6 w-6", liked && "fill-current")} />
                    </button>
                  </div>
                </div>

                {/* Progress bar : forme d'onde du mix quand elle existe */}
                <div className="w-full space-y-2">
                  {mixDetail && mixDetail.waveform.length > 0 && duration > 0 ? (
                    <Waveform values={mixDetail.waveform} currentTime={currentTime} duration={duration} onSeek={seek} className="w-full h-20 sm:h-28" />
                  ) : (
                    <ProgressSlider currentTime={currentTime} duration={duration} onSeek={seek} className="w-full" />
                  )}

                  <div className="flex items-center justify-between text-sm font-medium text-muted tabular-nums">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(track.durationSec ?? duration)}</span>
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="w-full flex items-center justify-center gap-3 sm:gap-6">
                  <button
                    onClick={toggleShuffle}
                    className={cn(
                      "h-11 w-11 flex items-center justify-center rounded-full",
                      isShuffled ? "text-purple-400 bg-purple-500/10" : "text-zinc-400 hover:text-white"
                    )}
                    aria-label={tr("Lecture aléatoire", "Shuffle")}
                  >
                    <Shuffle className="h-5 w-5" />
                  </button>

                  <button
                    onClick={prev}
                    className="h-12 w-12 flex items-center justify-center text-zinc-300 hover:text-white hover:scale-[1.03] active:scale-[0.97] transition"
                    aria-label={tr("Piste précédente", "Previous track")}
                  >
                    <SkipBack className="h-7 w-7" />
                  </button>

                  <button
                    onClick={togglePlay}
                    disabled={isLoading}
                    className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-brand-gradient flex items-center justify-center text-white hover:scale-[1.03] active:scale-[0.97] transition disabled:opacity-50"
                    aria-label={isPlaying ? "Pause" : tr("Lecture", "Play")}
                  >
                    {isLoading ? (
                      <svg className="h-7 w-7 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                      </svg>
                    ) : isPlaying ? (
                      <Pause className="h-8 w-8" />
                    ) : (
                      <Play className="h-8 w-8 ml-1 fill-current" />
                    )}
                  </button>

                  <button
                    onClick={next}
                    className="h-12 w-12 flex items-center justify-center text-zinc-300 hover:text-white hover:scale-[1.03] active:scale-[0.97] transition"
                    aria-label={tr("Piste suivante", "Next track")}
                  >
                    <SkipForward className="h-7 w-7" />
                  </button>

                  <button
                    onClick={cycleRepeat}
                    className={cn(
                      "h-11 w-11 flex items-center justify-center rounded-full",
                      repeatMode !== "none" ? "text-purple-400 bg-purple-500/10" : "text-zinc-400 hover:text-white"
                    )}
                    aria-label={tr("Répétition", "Repeat")}
                  >
                    {repeatMode === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
                  </button>
                </div>

                {/* Volume slider */}
                <div className="w-full flex items-center justify-center gap-3 max-w-xs max-sm:hidden">
                  <button
                    onClick={toggleMute}
                    aria-label={isMuted || volume === 0 ? tr("Rétablir le son", "Unmute") : tr("Couper le son", "Mute")}
                    className="text-zinc-400 hover:text-white transition-colors"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full accent-purple-500 cursor-pointer h-1.5 bg-white/10 rounded-lg"
                    aria-label="Volume"
                  />
                </div>
              </div>
            ) : (
              /* Queue list */
              <div className="w-full h-full flex flex-col">
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] mb-4">
                  <h3 className="text-2xl font-extrabold text-white">{tr("File d'attente", "Queue")} ({queue.length})</h3>
                  <button
                    onClick={() => setActiveTab("player")}
                    className="text-sm text-purple-300 underline underline-offset-4"
                  >
                    {tr("Retour au player", "Back to player")}
                  </button>
                </div>

                {queue.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-subtle text-sm py-12">
                    <Music className="h-10 w-10 mb-2 opacity-30" />
                    {tr("Aucun titre suivant dans la file", "Nothing next in the queue")}
                  </div>
                ) : (
                  <div className="space-y-2 ">
                    {queue.map((item, idx) => {
                      const isCurrent = idx === queueIndex;
                      return (
                        <button
                          type="button"
                          key={`${item.id}-${idx}`}
                          onClick={() => play(item, queue)}
                          aria-current={isCurrent ? "true" : undefined}
                          className={cn(
                            "flex w-full items-center gap-3 p-2 rounded-xl text-left",
                            isCurrent
                              ? "bg-white/[0.08] text-purple-200"
                              : "hover:bg-white/[0.06] text-white"
                          )}
                        >
                          <div className="relative h-12 w-12 rounded-lg overflow-hidden flex-shrink-0 bg-surface-3">
                            {item.coverUrl ? (
                              <Image src={item.coverUrl} alt={item.title} fill className="object-cover" sizes="48px" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center bg-purple-900/30 text-xs">
                                <Music className="h-4 w-4 text-purple-300" />
                              </div>
                            )}
                            {isCurrent && isPlaying && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-purple-400">
                                <PlayingBars className="text-purple-300" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{item.title}</p>
                            <p className="text-xs text-zinc-400 truncate mt-0.5">{item.artist.stageName}</p>
                          </div>

                          {item.durationSec && (
                            <span className="text-xs text-subtle flex-shrink-0">
                              {formatDuration(item.durationSec)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>
  );
}
