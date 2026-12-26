"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RankedRow } from "@/app/(frontend)/components/trending/ranked-row";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { analyticsApi, type TopContentItem } from "@/app/(frontend)/lib/api/analytics";
import { formatCount, genreLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";

type SortKey = "playCount" | "likeCount" | "commentCount";
type ContentType = "all" | "mix" | "track";

const TOP_LIMIT = 15;

/** Classement des mixes et morceaux du DJ, avec écoute directe. */
export function TopContentTab() {
  const { language, tr } = useI18n();
  const { play, track: currentTrack, isPlaying, togglePlay } = usePlayer();
  const [sort, setSort] = useState<SortKey>("playCount");
  const [type, setType] = useState<ContentType>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["analytics-top-content", sort],
    queryFn: () => analyticsApi.topContent(sort, TOP_LIMIT),
  });
  const items = [...(data?.data.mixes ?? []), ...(data?.data.tracks ?? [])]
    .filter((item) => type === "all" || item.type === type)
    .sort((a, b) => b[sort] - a[sort]);

  const playItem = (item: TopContentItem) => {
    if (!item.audioUrl) return;
    if (currentTrack?.id === item.id) {
      togglePlay();
      return;
    }
    play({
      id: item.id, slug: item.slug, title: item.title, audioUrl: item.audioUrl, coverUrl: item.coverUrl,
      durationSec: item.durationSec ?? null, type: item.type,
      artist: { id: "creator", slug: "", stageName: tr("Mon profil DJ", "My DJ profile"), avatarUrl: null },
    });
  };

  const sorts: Array<{ id: SortKey; label: string; unit: string }> = [
    { id: "playCount", label: tr("Par écoutes", "By plays"), unit: tr("écoutes", "plays") },
    { id: "likeCount", label: tr("Par j'aime", "By likes"), unit: tr("j'aime", "likes") },
    { id: "commentCount", label: tr("Par commentaires", "By comments"), unit: tr("commentaires", "comments") },
  ];
  const others = sorts.filter((s) => s.id !== sort);
  const unit = sorts.find((s) => s.id === sort)?.unit;

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:justify-between">
        <ChipRow label={tr("Trier", "Sort")}>
          {sorts.map((s) => <Chip key={s.id} selected={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</Chip>)}
        </ChipRow>
        <ChipRow label={tr("Type de contenu", "Content type")}>
          <Chip selected={type === "all"} onClick={() => setType("all")}>{tr("Tout", "All")}</Chip>
          <Chip selected={type === "mix"} onClick={() => setType("mix")}>Mixes</Chip>
          <Chip selected={type === "track"} onClick={() => setType("track")}>{tr("Morceaux", "Tracks")}</Chip>
        </ChipRow>
      </div>
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : items.length > 0 ? (
        <ol className="border-b border-line">
          {items.map((item, i) => (
            <RankedRow
              key={item.id}
              rank={i + 1}
              title={item.title}
              href={item.type === "mix" ? `/mixes/${item.slug}` : undefined}
              subtitle={genreLabel(item.genre, language)}
              details={others.map((s) => `${formatCount(item[s.id])} ${s.unit}`)}
              plays={`${formatCount(item[sort])} ${unit}`}
              imageUrl={item.coverUrl}
              current={currentTrack?.id === item.id}
              playing={currentTrack?.id === item.id && isPlaying}
              onPlay={item.audioUrl ? () => playItem(item) : undefined}
            />
          ))}
        </ol>
      ) : (
        <p className="border-t border-line pt-4 text-sm text-muted">{tr("Rien à classer pour l'instant.", "Nothing to rank yet.")}</p>
      )}
    </section>
  );
}
