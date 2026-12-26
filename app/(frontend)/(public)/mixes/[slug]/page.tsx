"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Heart, ListPlus, Music, Pause, Play, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { MixCard } from "@/app/(frontend)/components/cards/mix-card";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Waveform } from "@/app/(frontend)/components/player/waveform";
import { mixToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useLikedMixIds } from "@/app/(frontend)/hooks/use-liked-mix-ids";
import { useAddToPlaylist } from "@/app/(frontend)/providers/playlist-modal-provider";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { MixCommentsThread } from "@/app/(frontend)/components/comments/mix-comments-thread";
import { formatDuration, formatCount, timeAgo, genreLabel, MIX_TYPE_LABELS, cn, playsLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { MixTracklist } from "@/app/(frontend)/components/player/mix-tracklist";
import { ShareMixDialog } from "@/app/(frontend)/components/share/share-mix-dialog";
import { ReportButton } from "@/app/(frontend)/components/reports/report-button";
import { parseTimeParam, timestamp } from "@/app/(frontend)/lib/time-param";

export default function MixDetailPage() {
  const { tr, language } = useI18n();
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { play, track: currentTrack, isPlaying, togglePlay, currentTime, duration, seek, resume } = usePlayer();
  const searchParams = useSearchParams();
  const [shareOpen, setShareOpen] = useState(false);
  const { isLiked, toggleLike, isPending: likePending } = useLikedMixIds();
  const { openAddToPlaylist } = useAddToPlaylist();
  const [activeTab, setActiveTab] = useState<"tracklist" | "comments">("tracklist");
  const [coverErr, setCoverErr] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["mix", slug],
    queryFn: () => mixesApi.getBySlug(slug),
    enabled: !!slug,
  });

  const { data: similarData } = useQuery({
    queryKey: ["similar-mixes", slug],
    queryFn: () => discoveryApi.similarMixes(slug, 6),
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div aria-hidden className="page">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-10">
          <Skeleton className="aspect-square w-44 flex-shrink-0 rounded-2xl sm:w-72" />
          <div className="flex-1 space-y-4"><Skeleton className="h-20 w-full max-w-xl" /><Skeleton className="h-6 w-1/2" /></div>
        </div>
        <Skeleton className="mt-8 h-28 w-full sm:h-36" />
      </div>
    );
  }

  if (error || !data?.data) {
    return (
      <div className="page">
        <ErrorState
          title={tr("Mix introuvable", "Mix not found")}
          message={tr("Il a peut-être été retiré, ou le lien est incomplet.", "It may have been removed, or the link is incomplete.")}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const mix = data.data;
  const isCurrentMix = currentTrack?.id === mix.id;
  const liked = isLiked(mix.id);
  // Lien partagé à un moment précis (?t=750 ou ?t=12:30), ignoré s'il dépasse la fin du mix
  const requestedStart = parseTimeParam(searchParams.get("t"));
  const sharedStart = requestedStart && (!mix.durationSec || requestedStart < mix.durationSec) ? requestedStart : null;
  const totalSec = (isCurrentMix && duration) || mix.durationSec || 0;

  const startAt = (sec?: number) => {
    const playerTrack = mixToPlayerTrack(mix);
    if (!playerTrack) {
      toast.error(tr("L'audio de ce mix n'est pas encore disponible", "This mix's audio isn't available yet"));
      return;
    }
    play(playerTrack, undefined, sec);
  };
  const handlePlay = () => (isCurrentMix ? togglePlay() : startAt(sharedStart ?? undefined));
  const handleSeek = (sec: number) => {
    if (!isCurrentMix) return startAt(sec);
    seek(sec);
    if (!isPlaying) resume();
  };
  const handleLike = () => {
    if (!user) toast.error(tr("Connectez-vous pour aimer ce mix", "Log in to like this mix"));
    else if (!likePending) toggleLike(mix.id);
  };

  const facts = [
    genreLabel(mix.genre, language),
    MIX_TYPE_LABELS[mix.mixType] ?? mix.mixType,
    mix.durationSec ? formatDuration(mix.durationSec) : null,
  ].filter(Boolean).join(", ");
  const counts = [
    playsLabel(mix.playCount, language),
    `${formatCount(mix.likeCount)} ${tr("j'aime", "likes")}`,
    mix.publishedAt ? timeAgo(mix.publishedAt, language) : null,
  ].filter(Boolean).join(", ");

  return (
    <div className="page">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-10">
        <div className="relative aspect-square w-44 flex-shrink-0 overflow-hidden rounded-2xl bg-surface-2 sm:w-60 lg:w-72">
          {mix.coverUrl && !coverErr ? (
            <Image src={mix.coverUrl} alt="" fill priority sizes="(max-width: 640px) 176px, 288px" className="object-cover" onError={() => setCoverErr(true)} />
          ) : (
            <span className="flex h-full w-full items-center justify-center"><Music className="h-14 w-14 text-subtle" /></span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="type-poster break-words text-5xl text-white sm:text-7xl lg:text-8xl">{mix.title}</h1>
          <p className="mt-4 text-lg">
            <Link href={`/artists/${mix.artist.slug}`} className="font-semibold text-white underline-offset-4 hover:underline">
              {mix.artist.stageName}
            </Link>
          </p>
          <p className="mt-1 text-sm text-zinc-200 tabular-nums sm:text-base">{facts}</p>
          <p className="text-sm text-muted tabular-nums">{counts}</p>
        </div>
      </header>

      {mix.waveform?.length > 0 && totalSec > 0 && (
        <Waveform
          values={mix.waveform}
          currentTime={isCurrentMix ? currentTime : 0}
          duration={totalSec}
          onSeek={handleSeek}
          idle={!isCurrentMix}
          pitch={7}
          className="mt-8 h-24 w-full sm:h-32"
        />
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button onClick={handlePlay} size="lg" className="max-sm:w-full" disabled={!mix.audioUrl}>
          {isCurrentMix && isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
          {isCurrentMix && isPlaying
            ? tr("Mettre en pause", "Pause")
            : !isCurrentMix && sharedStart
              ? tr(`Écouter à partir de ${timestamp(sharedStart)}`, `Play from ${timestamp(sharedStart)}`)
              : tr("Écouter", "Play")}
        </Button>
        <Button variant="secondary" size="icon" onClick={handleLike} aria-pressed={liked} aria-label={tr("J'aime", "Like")} className={cn(liked && "text-brand-2")}>
          <Heart className={cn("h-5 w-5", liked && "fill-current")} />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => openAddToPlaylist({ id: mix.id, type: "mix", title: mix.title, coverUrl: mix.coverUrl, artistName: mix.artist.stageName })}
          aria-label={tr("Ajouter à une playlist", "Add to a playlist")}
          title={tr("Ajouter à une playlist", "Add to a playlist")}
        >
          <ListPlus className="h-5 w-5" />
        </Button>
        <Button variant="secondary" size="icon" onClick={() => setShareOpen(true)} aria-label={tr("Partager", "Share")} title={tr("Partager", "Share")}>
          <Share2 className="h-5 w-5" />
        </Button>
        <ReportButton targetType="MIX" targetId={mix.id} targetLabel={mix.title} ownerId={mix.artist.userId} />
      </div>

      {(mix.description || mix.tags.length > 0) && (
        <div className="mt-8 space-y-3">
          {mix.description && <p className="max-w-[68ch] whitespace-pre-line leading-relaxed text-zinc-200">{mix.description}</p>}
          {mix.tags.length > 0 && (
            <ul className="flex flex-wrap gap-x-4">
              {mix.tags.map((tag) => (
                <li key={tag}>
                  <Link href={`/explore?q=${encodeURIComponent(tag)}`} className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:text-white hover:underline">#{tag}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Tabs
        label={tr("Détails du mix", "Mix details")}
        className="mb-6 mt-10"
        active={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "tracklist", label: "Tracklist", count: mix.tracklist.length },
          { id: "comments", label: tr("Commentaires", "Comments"), count: mix.commentCount },
        ]}
      />
      <div className="max-w-4xl">
        {activeTab === "tracklist" ? <MixTracklist mix={mix} /> : <MixCommentsThread mix={mix} />}
      </div>

      {shareOpen && (
        <ShareMixDialog mix={mix} defaultSec={isCurrentMix ? currentTime : sharedStart} onClose={() => setShareOpen(false)} />
      )}

      {(similarData?.data?.length ?? 0) > 0 && (
        <section className="mt-20">
          <SectionHeader title={tr("À écouter ensuite", "Listen next")} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {similarData!.data.map((m) => <MixCard key={m.id} mix={m} />)}
          </div>
        </section>
      )}
    </div>
  );
}
