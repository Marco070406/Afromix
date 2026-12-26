"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, ListPlus, Music, Play } from "lucide-react";
import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";
import { VerifiedBadge } from "@/app/(frontend)/components/ui/verified-badge";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

interface RankedRowProps {
  rank: number;
  title: string;
  /** Page du mix ou du DJ ; un morceau n'a pas de page */
  href?: string;
  subtitle?: React.ReactNode;
  /** Colonnes de texte affichées à partir de la tablette */
  details?: ReadonlyArray<string>;
  plays: string;
  imageUrl: string | null;
  round?: boolean;
  verified?: boolean;
  current: boolean;
  playing: boolean;
  /** Absent si rien n'est écoutable */
  onPlay?: () => void;
  liked?: boolean;
  onLike?: () => void;
  onAdd?: () => void;
}

const PODIUM_SIZE = 3;

/** Ligne de classement, commune aux mixes, aux DJ et aux morceaux. Le podium est plus grand. */
export function RankedRow(props: RankedRowProps) {
  const { rank, title, href, subtitle, details = [], plays, imageUrl, round, verified, current, playing, onPlay, liked, onLike, onAdd } = props;
  const { tr } = useI18n();
  const [imgErr, setImgErr] = useState(false);
  const podium = rank <= PODIUM_SIZE;

  return (
    <li className={cn("group flex items-center gap-3 border-t border-line sm:gap-5", podium ? "py-4" : "py-2.5", current && "bg-white/[0.04]")}>
      <span
        className={cn(
          "type-poster flex-shrink-0 text-center tabular-nums",
          podium ? "w-10 text-6xl sm:w-20 sm:text-8xl" : "w-10 text-2xl text-muted sm:w-20 sm:text-3xl",
          rank === 1 ? "text-gold" : podium && "text-white/85"
        )}
      >
        {rank}
      </span>

      <span
        className={cn(
          "relative flex-shrink-0 overflow-hidden bg-surface-3",
          round ? "rounded-full" : "rounded-xl",
          podium ? "h-16 w-16 sm:h-24 sm:w-24" : "h-12 w-12"
        )}
      >
        {imageUrl && !imgErr ? (
          <Image src={imageUrl} alt="" fill sizes={podium ? "96px" : "48px"} className="object-cover" onError={() => setImgErr(true)} />
        ) : (
          <span className="flex h-full w-full items-center justify-center"><Music className="h-5 w-5 text-subtle" /></span>
        )}
      </span>

      <div className="min-w-0 flex-1">
        <h2 className={cn("flex items-center gap-1.5 font-bold", podium ? "text-lg sm:text-2xl" : "text-base", current ? "text-purple-300" : "text-white")}>
          {href
            ? <Link href={href} className="line-clamp-2 underline-offset-4 hover:underline sm:line-clamp-1">{title}</Link>
            : <span className="line-clamp-2 sm:line-clamp-1">{title}</span>}
          {verified && <VerifiedBadge className="text-base" />}
        </h2>
        {subtitle && <div className="truncate text-sm text-muted">{subtitle}</div>}
        <p className="text-xs text-subtle tabular-nums sm:hidden">{plays}</p>
      </div>

      {details.map((detail, i) => (
        <span key={i} className={cn("hidden w-28 flex-shrink-0 truncate text-sm text-muted tabular-nums", i === 0 ? "lg:block" : "xl:block")}>{detail}</span>
      ))}
      <span className="hidden w-28 flex-shrink-0 text-right text-sm text-zinc-200 tabular-nums sm:block">{plays}</span>

      <div className="flex flex-shrink-0 items-center">
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            aria-label={tr(`Ajouter ${title} à une playlist`, `Add ${title} to a playlist`)}
            title={tr("Ajouter à une playlist", "Add to a playlist")}
            className="hidden h-11 w-10 items-center justify-center text-subtle hover:text-white sm:flex"
          >
            <ListPlus className="h-4 w-4" />
          </button>
        )}
        {onLike && (
          <button
            type="button"
            onClick={onLike}
            aria-pressed={!!liked}
            aria-label={tr(`J'aime ${title}`, `Like ${title}`)}
            className={cn("flex h-11 w-10 items-center justify-center active:scale-90", liked ? "text-brand-2" : "text-subtle hover:text-white")}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-current")} />
          </button>
        )}
        {onPlay && (
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? tr(`Mettre en pause ${title}`, `Pause ${title}`) : tr(`Écouter ${title}`, `Play ${title}`)}
            className={cn(
              "ml-1 flex h-11 w-11 items-center justify-center rounded-full text-white active:scale-[0.94]",
              current ? "bg-brand-gradient" : "border border-line-strong hover:border-white/40 hover:bg-white/[0.06]"
            )}
          >
            {current ? <PlayingBars paused={!playing} /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </button>
        )}
      </div>
    </li>
  );
}
