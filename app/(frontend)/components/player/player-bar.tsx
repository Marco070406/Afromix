"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  Repeat1,
  Heart,
  Maximize2,
  Share2,
  ListMusic,
  ListPlus,
  X,
  Music,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { FullscreenPlayer } from "@/app/(frontend)/components/player/fullscreen-player";
import { QueueDrawer } from "@/app/(frontend)/components/player/queue-drawer";
import { ShareMixDialog } from "@/app/(frontend)/components/share/share-mix-dialog";
import { ProgressSlider } from "@/app/(frontend)/components/player/progress-slider";
import { Waveform, useTrackWaveform } from "@/app/(frontend)/components/player/waveform";
import { formatDuration } from "@/app/(frontend)/lib/utils";
import { cn } from "@/app/(frontend)/lib/utils";
import { useLikedMixIds } from "@/app/(frontend)/hooks/use-liked-mix-ids";
import { useAddToPlaylist } from "@/app/(frontend)/providers/playlist-modal-provider";

export function PlayerBar() {
  const {
    track, isPlaying, isLoading, currentTime, duration,
    volume, isMuted, isShuffled, repeatMode,
    togglePlay, seek, setVolume, toggleMute,
    next, prev, toggleShuffle, cycleRepeat,
    clearQueue,
  } = usePlayer();
  const { user } = useAuth();
  const { t, tr } = useI18n();
  const { isLiked, toggleLike, isPending: likePending } = useLikedMixIds();
  const { openAddToPlaylist } = useAddToPlaylist();
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Expose la présence du lecteur : la zone de contenu réserve sa hauteur (--player-h)
  useEffect(() => {
    document.documentElement.dataset.player = track ? "on" : "off";
  }, [track]);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const waveform = useTrackWaveform(track);
  const [desktopCoverErr, setDesktopCoverErr] = useState(false);
  const [mobileCoverErr, setMobileCoverErr] = useState(false);

  const liked = isLiked(track?.id ?? "");

  const handleLike = () => {
    if (!user) { toast.error(t("player.loginToLike")); return; }
    if (!track || likePending) return;
    toggleLike(track.id);
  };

  const handleAddToPlaylist = () => {
    if (!track) return;
    openAddToPlaylist({
      id: track.id,
      type: track.type === "track" ? "track" : "mix",
      title: track.title,
      coverUrl: track.coverUrl,
      artistName: track.artist?.stageName,
    });
  };

  const handleShare = () => {
    if (!track) return;
    // Un mix se partage à l'instant en cours ; un morceau n'a pas de page, on partage son artiste
    if (track.type === "mix") {
      setIsShareOpen(true);
      return;
    }
    const url = `${window.location.origin}/artists/${track.artist.slug}`;
    if (navigator.share) {
      navigator.share({ title: track.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success(t("player.copied"));
    }
  };

  // ── Global keyboard shortcuts (desktop) ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Skip when focus is inside a text input or modal
      if (!track || e.ctrlKey || e.metaKey || e.altKey) return;
      const focused = document.activeElement;
      if (focused?.closest("input, textarea, select, [contenteditable='true'], [role='menu'], [role='listbox']")) return;
      // Espace active déjà le bouton ou le lien qui a le focus
      if (e.key === " " && focused?.closest("button, a, [role='button']")) return;

      switch (e.key) {
        case " ":
          e.preventDefault();
          if (track) togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (track) seek(Math.max(0, currentTime - 10));
          break;
        case "ArrowRight":
          e.preventDefault();
          if (track) seek(currentTime + 10);
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.1));
          break;
        case "m":
        case "M":
          e.preventDefault();
          toggleMute();
          break;
        case "q":
        case "Q":
          e.preventDefault();
          setIsQueueOpen((prev) => !prev);
          break;
        case "n":
        case "N":
          e.preventDefault();
          next();
          break;
        case "p":
        case "P":
          e.preventDefault();
          prev();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [track, togglePlay, seek, setVolume, toggleMute, currentTime, volume, next, prev]);

  if (!track) return null;

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <>
      {/* ── Lecteur ordinateur : titre, commandes, options ── */}
      <section
        aria-label={tr("Lecteur", "Player")}
        className="hidden lg:block fixed bottom-0 left-0 right-0 z-40 h-22 bg-surface border-t border-line animate-slide-up"
      >
        <div className="h-full flex items-center justify-between gap-4 px-6">
          {/* Left Column: Track info */}
          <div className="flex items-center gap-3 w-[300px] min-w-0">
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              aria-label={t("player.fullscreen")}
              className="relative h-14 w-14 rounded-xl overflow-hidden flex-shrink-0 bg-surface-3 group"
            >
              {track.coverUrl && !desktopCoverErr ? (
                <Image src={track.coverUrl} alt={track.title} fill className="object-cover group-hover:scale-[1.03] transition-transform" sizes="52px" onError={() => setDesktopCoverErr(true)} />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-surface-3">
                  <Music className="h-6 w-6 text-purple-300" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Maximize2 className="h-4 w-4" />
              </div>
            </button>
            <div className="min-w-0">
              <Link
                href={`/mixes/${track.slug}`}
                className="text-sm font-semibold text-white truncate block hover:underline underline-offset-2"
              >
                {track.title}
              </Link>
              {track.artist && (
                <Link
                  href={`/artists/${track.artist.slug}`}
                  className="text-xs text-zinc-400 truncate block hover:text-zinc-200 transition-colors mt-0.5"
                >
                  {track.artist.stageName}
                </Link>
              )}
            </div>
            <button
              onClick={handleLike}
              disabled={likePending}
              className={cn(
                "ml-1 p-2 rounded-full hover:bg-white/[0.06] flex-shrink-0 transition-colors",
                liked ? "text-pink-500" : "text-subtle hover:text-pink-400"
              )}
              aria-label={liked ? tr("Retirer le like", "Unlike") : tr("J'aime", "Like")}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
            </button>
            <button
              onClick={handleAddToPlaylist}
              className="p-2 rounded-full hover:bg-white/[0.06] flex-shrink-0 text-subtle hover:text-purple-400 transition-colors"
              title={tr("Ajouter à une playlist", "Add to a playlist")}
              aria-label={tr("Ajouter à une playlist", "Add to a playlist")}
            >
              <ListPlus className="h-4 w-4" />
            </button>
          </div>

          {/* Center Column: Controls */}
          <div className="flex-1 flex flex-col items-center gap-1 max-w-2xl">
            <div className="flex items-center gap-4">
              <button
                onClick={toggleShuffle}
                className={cn("p-2 rounded-full hover:bg-white/[0.06] transition-colors", isShuffled ? "text-purple-400" : "text-zinc-400 hover:text-white")}
                aria-label={tr("Lecture aléatoire", "Shuffle")}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button onClick={prev} className="p-2 text-zinc-300 hover:text-white active:scale-90 transition" aria-label={tr("Précédent", "Previous")}>
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                onClick={togglePlay}
                disabled={isLoading}
                className="h-10 w-10 rounded-full bg-brand-gradient flex items-center justify-center text-white hover:scale-[1.06] active:scale-[0.94] disabled:opacity-50"
                aria-label={isPlaying ? tr("Pause", "Pause") : tr("Lecture", "Play")}
              >
                {isLoading ? (
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                ) : isPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="h-5 w-5 ml-0.5 fill-current" />
                )}
              </button>

              <button onClick={next} className="p-2 text-zinc-300 hover:text-white active:scale-90 transition" aria-label={tr("Suivant", "Next")}>
                <SkipForward className="h-5 w-5" />
              </button>

              <button
                onClick={cycleRepeat}
                className={cn("p-2 rounded-full hover:bg-white/[0.06] transition-colors", repeatMode !== "none" ? "text-purple-400" : "text-zinc-400 hover:text-white")}
                aria-label={tr("Répétition", "Repeat")}
              >
                {repeatMode === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
              </button>
            </div>

            {/* Temps, avec la forme d'onde du mix quand elle existe */}
            {waveform.length > 0 && duration > 0 ? (
              <div className="w-full flex items-center gap-3 text-xs font-medium text-zinc-400 tabular-nums">
                <span className="w-10 text-right">{formatDuration(currentTime)}</span>
                <Waveform values={waveform} currentTime={currentTime} duration={duration} onSeek={seek} className="flex-1 h-7" />
                <span className="w-10">{formatDuration(duration)}</span>
              </div>
            ) : (
              <div className="w-full flex items-center gap-3 text-xs font-medium text-zinc-400 tabular-nums">
                <span className="w-10 text-right">{formatDuration(currentTime)}</span>
                <ProgressSlider currentTime={currentTime} duration={duration} onSeek={seek} className="flex-1" />
                <span className="w-10">{formatDuration(track.durationSec ?? duration)}</span>
              </div>
            )}
          </div>

          {/* Right Column: Queue, Share, Volume, Fullscreen */}
          <div className="flex items-center gap-1 w-[300px] justify-end">
            {/* Queue Toggle button */}
            <button
              onClick={() => setIsQueueOpen((prev) => !prev)}
              aria-expanded={isQueueOpen}
              className={cn(
                "transition-colors p-2 rounded-full",
                isQueueOpen
                  ? "text-purple-300 bg-purple-500/15"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              )}
              title={`${t("player.queue")} [Q]`}
              aria-label={t("player.queue")}
            >
              <ListMusic className="h-4 w-4" />
            </button>

            {/* Share button */}
            <button
              onClick={handleShare}
              className="text-zinc-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/[0.06]"
              title={t("player.share")}
              aria-label={t("btn.share")}
            >
              <Share2 className="h-4 w-4" />
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleMute}
                aria-pressed={isMuted}
                aria-label={isMuted || volume === 0 ? tr("Rétablir le son", "Unmute") : tr("Couper le son", "Mute")}
                className="text-zinc-400 hover:text-white p-2 rounded-full hover:bg-white/[0.06]"
              >
                {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-20 accent-purple-500 cursor-pointer h-1 bg-white/20 rounded-lg"
                aria-label="Volume"
              />
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={() => setIsFullscreen(true)}
              className="text-zinc-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/[0.06]"
              title={t("player.fullscreen")}
              aria-label={t("player.fullscreen")}
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            {/* Close / Dismiss Player */}
            <button
              onClick={clearQueue}
              className="text-subtle hover:text-white transition-colors p-2 rounded-full hover:bg-white/[0.08]"
              title={tr("Fermer le lecteur", "Close player")}
              aria-label={tr("Fermer le lecteur", "Close player")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Mini-lecteur du téléphone ── */}
      <section
        aria-label={tr("Lecteur", "Player")}
        className="lg:hidden fixed bottom-[var(--bottom-nav-h)] left-0 right-0 z-30 bg-surface animate-slide-up"
      >
        <div aria-hidden className="h-0.5 bg-white/[0.12]">
          <div className="h-full origin-left bg-brand-gradient" style={{ transform: `scaleX(${progress})` }} />
        </div>

        <div className="flex h-16 items-center gap-2 px-3">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label={tr(`Ouvrir le lecteur : ${track.title}`, `Open player: ${track.title}`)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-80"
          >
            <span className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl bg-surface-3">
              {track.coverUrl && !mobileCoverErr ? (
                <Image src={track.coverUrl} alt="" fill className="object-cover" sizes="44px" onError={() => setMobileCoverErr(true)} />
              ) : (
                <span className="flex h-full w-full items-center justify-center"><Music className="h-5 w-5 text-subtle" /></span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{track.title}</span>
              {track.artist && <span className="block truncate text-xs text-muted">{track.artist.stageName}</span>}
            </span>
          </button>

          {/* Mobile controls */}
          <div className="flex items-center">
            <button
              onClick={handleLike}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-full transition-colors",
                liked ? "text-pink-500" : "text-subtle"
              )}
              aria-pressed={liked}
              aria-label={tr("J'aime", "Like")}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
            </button>

            <button
              onClick={togglePlay}
              disabled={isLoading}
              className="h-10 w-10 rounded-full bg-brand-gradient flex items-center justify-center text-white active:scale-[0.94] disabled:opacity-50"
              aria-label={isPlaying ? tr("Pause", "Pause") : tr("Lecture", "Play")}
            >
              {isLoading ? (
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
              ) : isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>

            <button onClick={next} className="h-10 w-10 flex items-center justify-center text-zinc-400" aria-label={tr("Suivant", "Next")}>
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              onClick={clearQueue}
              className="h-10 w-10 flex items-center justify-center text-subtle hover:text-white"
              aria-label={tr("Fermer le lecteur", "Close player")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Fullscreen modal ── */}
      <FullscreenPlayer
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        liked={liked}
        onToggleLike={handleLike}
        onAddToPlaylist={handleAddToPlaylist}
      />

      {isShareOpen && track?.type === "mix" && (
        <ShareMixDialog
          mix={{ slug: track.slug, title: track.title, durationSec: track.durationSec ?? (duration || null) }}
          defaultSec={currentTime}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      {/* ── Queue Drawer ── */}
      <QueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
      />
    </>
  );
}
