"use client";

import { useState } from "react";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { timestamp } from "@/app/(frontend)/lib/time-param";
import { cn } from "@/app/(frontend)/lib/utils";

const KEY_STEP_SEC = 5;

interface ProgressSliderProps {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  className?: string;
}

/** Barre de progression simple, pour un titre sans forme d'onde : clic, survol et flèches du clavier. */
export function ProgressSlider({ currentTime, duration, onSeek, className }: ProgressSliderProps) {
  const { tr } = useI18n();
  const [hover, setHover] = useState<{ x: number; time: number } | null>(null);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const pointAt = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    return { x, time: (x / rect.width) * duration };
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? KEY_STEP_SEC : e.key === "ArrowLeft" ? -KEY_STEP_SEC : 0;
    if (!step) return;
    e.preventDefault();
    // Sinon le raccourci global du lecteur (±10 s) s'ajouterait à ce pas de 5 s
    e.stopPropagation();
    onSeek(Math.max(0, Math.min(duration, currentTime + step)));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={tr("Position dans le titre", "Position in the track")}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      aria-valuetext={timestamp(currentTime)}
      onClick={(e) => duration > 0 && onSeek(pointAt(e).time)}
      onMouseMove={(e) => duration > 0 && setHover(pointAt(e))}
      onMouseLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      className={cn("group/bar relative flex h-5 cursor-pointer items-center rounded-sm", className)}
    >
      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.18] transition-transform group-hover/bar:scale-y-150">
        <div className="h-full w-full origin-left bg-brand-gradient" style={{ transform: `scaleX(${progress})` }} />
      </div>
      {hover && (
        <span
          className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md bg-surface-3 px-2 py-0.5 text-xs text-white tabular-nums"
          style={{ left: hover.x }}
        >
          {timestamp(hover.time)}
        </span>
      )}
    </div>
  );
}
