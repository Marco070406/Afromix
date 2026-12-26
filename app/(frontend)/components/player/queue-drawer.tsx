"use client";

import { useDialogFocus } from "@/app/(frontend)/hooks/use-dialog-focus";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Play,
  Pause,
  Trash2,
  Music,
} from "lucide-react";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { formatDuration } from "@/app/(frontend)/lib/utils";

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QueueDrawer({ isOpen, onClose }: QueueDrawerProps) {
  const {
    track,
    queue,
    queueIndex,
    isPlaying,
    jumpToQueueIndex,
    removeFromQueue,
    clearQueue,
    togglePlay,
  } = usePlayer();
  const { language, tr } = useI18n();

  // Close on Escape
  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  // Split queue into: current, upcoming, and past
  const currentTrack = track;
  const upcomingTracks = queue.slice(queueIndex + 1);
  const previousTracks = queue.slice(0, queueIndex);

  const shortcuts = [
    { keys: tr("Espace", "Space"), action: tr("lecture ou pause", "play or pause") },
    { keys: "← →", action: tr("10 secondes", "10 seconds") },
    { keys: "↑ ↓", action: "volume" },
    { keys: "M", action: tr("couper le son", "mute") },
    { keys: "Q", action: tr("file d'attente", "queue") },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={tr("File d'attente", "Queue")}
          tabIndex={-1}
          className="w-screen max-w-md bg-surface outline-none border-l border-white/[0.08] shadow-2xl flex flex-col h-full animate-slide-left">
          {/* Header */}
          <div className="p-5 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div>
                <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
                  <span>{tr("File d'attente", "Queue")}</span>
                  <span className="text-base font-medium text-muted tabular-nums">{queue.length}</span>
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {queue.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="p-2.5 rounded-full text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title={language === "fr" ? "Vider la file" : "Clear queue"}
                aria-label={language === "fr" ? "Vider la file" : "Clear queue"}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                title={language === "fr" ? "Fermer" : "Close"}
                aria-label={language === "fr" ? "Fermer" : "Close"}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Queue Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* 1. Now Playing */}
            {currentTrack ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-muted">
                  <span>{language === "fr" ? "En cours de lecture" : "Now Playing"}</span>
                </p>

                <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface-2">
                  <div className="relative h-14 w-14 rounded-xl overflow-hidden flex-shrink-0 bg-surface-3 shadow-md">
                    {currentTrack.coverUrl ? (
                      <Image
                        src={currentTrack.coverUrl}
                        alt={currentTrack.title}
                        fill
                        className="object-cover"
                        sizes="52px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-purple-900/40 text-lg">
                        <Music className="h-5 w-5 text-purple-300" />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? "Pause" : tr("Lecture", "Play")}
                      className="absolute inset-0 bg-black/40 flex items-center justify-center text-white transition-opacity"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 fill-current text-purple-300" />
                      ) : (
                        <Play className="h-5 w-5 fill-current text-white ml-0.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {currentTrack.artist?.stageName}
                    </p>
                  </div>

                  {currentTrack.durationSec && (
                    <span className="text-xs text-zinc-400 tabular-nums flex-shrink-0 pr-1">
                      {formatDuration(currentTrack.durationSec)}
                    </span>
                  )}
                </div>
              </div>
            ) : null}

            {/* 2. Upcoming Tracks (À suivre) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted">
                  {language === "fr"
                    ? `À suivre (${upcomingTracks.length})`
                    : `Next in queue (${upcomingTracks.length})`}
                </p>
              </div>

              {upcomingTracks.length === 0 ? (
                <div className="border-t border-line pt-4">
                  <p className="text-sm text-muted">{tr("La file est vide.", "The queue is empty.")}</p>
                  <Link href="/explore" onClick={onClose} className="mt-1 inline-block py-1.5 text-sm font-semibold text-white underline underline-offset-4">
                    {tr("Trouver d'autres mixes", "Find more mixes")}
                  </Link>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {upcomingTracks.map((item, idx) => {
                    const realIndex = queueIndex + 1 + idx;
                    return (
                      <div
                        key={`${item.id}-${realIndex}`}
                        className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.05] transition-colors border border-transparent hover:border-white/[0.06]"
                      >
                        <span className="w-5 text-xs font-semibold text-subtle text-center flex-shrink-0">
                          {idx + 1}
                        </span>

                        <div
                          onClick={() => jumpToQueueIndex(realIndex)}
                          className="relative h-10 w-10 rounded-lg overflow-hidden flex-shrink-0 bg-surface-3 cursor-pointer shadow-sm"
                        >
                          {item.coverUrl ? (
                            <Image
                              src={item.coverUrl}
                              alt={item.title}
                              fill
                              className="object-cover group-hover:scale-[1.03] transition-transform"
                              sizes="40px"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs">
                              <Music className="h-4 w-4 text-purple-400" />
                            </div>
                          )}

                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => jumpToQueueIndex(realIndex)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p className="text-sm font-semibold text-white truncate group-hover:text-purple-300 transition-colors">
                            {item.title}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{item.artist?.stageName}</p>
                        </button>

                        {item.durationSec && (
                          <span className="text-xs text-subtle tabular-nums flex-shrink-0">
                            {formatDuration(item.durationSec)}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => removeFromQueue(realIndex)}
                          className="p-2 text-subtle hover:text-red-400 reveal-on-hover"
                          title={language === "fr" ? "Retirer de la file" : "Remove"}
                aria-label={language === "fr" ? "Retirer de la file" : "Remove"}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Previously played in queue (Précédents) */}
            {previousTracks.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-white/[0.06]">
                <p className="text-sm font-semibold text-muted">
                  {language === "fr"
                    ? `Écoutés précédemment (${previousTracks.length})`
                    : `Previously played (${previousTracks.length})`}
                </p>

                <div className="space-y-1">
                  {previousTracks.map((item, idx) => (
                    <button
                      type="button"
                      key={`prev-${item.id}-${idx}`}
                      onClick={() => jumpToQueueIndex(idx)}
                      className="group flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.04] w-full text-left"
                    >
                      <div className="relative h-8 w-8 rounded-lg overflow-hidden flex-shrink-0 bg-surface-3">
                        {item.coverUrl ? (
                          <Image src={item.coverUrl} alt={item.title} fill className="object-cover" sizes="32px" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs">
                            <Music className="h-3.5 w-3.5 text-zinc-400" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-zinc-400 truncate">{item.artist?.stageName}</p>
                      </div>
                      <span className="text-xs text-subtle tabular-nums">
                        {item.durationSec ? formatDuration(item.durationSec) : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <dl className="hidden flex-shrink-0 flex-wrap gap-x-5 gap-y-2 border-t border-line p-5 text-xs text-muted lg:flex">
            {shortcuts.map((shortcut) => (
              <div key={shortcut.keys} className="flex items-center gap-2">
                <dt><kbd className="rounded-md bg-surface-3 px-1.5 py-1 font-sans font-semibold text-white">{shortcut.keys}</kbd></dt>
                <dd>{shortcut.action}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
