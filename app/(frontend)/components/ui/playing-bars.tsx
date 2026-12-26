import { cn } from "@/app/(frontend)/lib/utils";

/** Petit égaliseur : signale le titre en cours, figé quand la lecture est en pause. */
export function PlayingBars({ paused = false, className }: { paused?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex h-4 items-end gap-0.5", paused && "bars-paused", className)}>
      <span className="bar-1 h-full w-[3px] rounded-full bg-current" />
      <span className="bar-2 h-full w-[3px] rounded-full bg-current" />
      <span className="bar-3 h-full w-[3px] rounded-full bg-current" />
    </span>
  );
}
