"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Check, Play, Search, Share2, Shuffle } from "lucide-react";
import { toast } from "sonner";
import type { ArtistSummary, MixSummary, TrackSummary } from "@/types/api";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { mixToPlayerTrack, playable, topMixToPlayerTrack, trackToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { countryName, formatCount, formatDuration, genreLabel, playsLabel } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { usePlayer, type PlayerTrack } from "@/app/(frontend)/providers/player-provider";
import { useAddToPlaylist } from "@/app/(frontend)/providers/playlist-modal-provider";
import { useLikedMixIds } from "@/app/(frontend)/hooks/use-liked-mix-ids";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Input } from "@/app/(frontend)/components/ui/input";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { RankedRow } from "@/app/(frontend)/components/trending/ranked-row";

const PERIODS = [
  { id: "24h", fr: "Aujourd'hui", en: "Today" },
  { id: "7d", fr: "Cette semaine", en: "This week" },
  { id: "30d", fr: "Ce mois-ci", en: "This month" },
] as const;
type Period = (typeof PERIODS)[number]["id"];

const TABS = ["mixes", "artists", "tracks"] as const;
type ChartTab = (typeof TABS)[number];

const CHART_GENRES = [
  "AFROBEATS", "AMAPIANO", "AFRO_HOUSE", "NDOMBOLO", "BONGO_FLAVA", "HIGHLIFE",
  "DANCEHALL", "KIZOMBA", "KUDURO", "RUMBA", "AFRO_SOUL", "SOCA",
];
const CHART_SIZE = 50;
const COPIED_FEEDBACK_MS = 2500;

const EMPTY = { mixes: [] as MixSummary[], tracks: [] as TrackSummary[], artists: [] as ArtistSummary[] };

function matches(query: string, ...fields: Array<string | null | undefined>): boolean {
  const q = query.trim().toLowerCase();
  return !q || fields.some((f) => f?.toLowerCase().includes(q));
}

function shuffled<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

function useChartFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    tab: TABS.find((id) => id === params.get("tab")) ?? ("mixes" as ChartTab),
    period: PERIODS.find((p) => p.id === params.get("period"))?.id ?? ("7d" as Period),
    genre: params.get("genre") ?? "",
  }));

  const update = (change: Partial<typeof filters>) => {
    const next = { ...filters, ...change };
    setFilters(next);
    const query = new URLSearchParams();
    if (next.tab !== "mixes") query.set("tab", next.tab);
    if (next.period !== "7d") query.set("period", next.period);
    if (next.genre) query.set("genre", next.genre);
    const text = query.toString();
    router.replace(`/trending${text ? `?${text}` : ""}`, { scroll: false });
  };
  return { ...filters, update };
}

function ChartActions({ tracks }: { tracks: PlayerTrack[] }) {
  const { tr } = useI18n();
  const { play } = usePlayer();
  const [copied, setCopied] = useState(false);

  const playAll = (shuffle: boolean) => {
    if (tracks.length === 0) {
      toast.info(tr("Aucun audio disponible dans ce classement", "No audio available in this chart"));
      return;
    }
    const queue = shuffle ? shuffled(tracks) : tracks;
    play(queue[0], queue);
    toast.success(tr(`Lecture lancée : ${queue.length} titres dans la file`, `Now playing: ${queue.length} in the queue`));
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success(tr("Lien du classement copié", "Chart link copied"));
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    } catch {
      toast.error(tr("Impossible de copier le lien", "Could not copy the link"));
    }
  };

  return (
    <>
      <Button onClick={() => playAll(false)}>
        <Play className="h-4 w-4 fill-current" />
        {tr("Tout écouter", "Play all")}
      </Button>
      <Button variant="secondary" onClick={() => playAll(true)}>
        <Shuffle className="h-4 w-4" />
        {tr("Aléatoire", "Shuffle")}
      </Button>
      <Button variant="secondary" size="icon" onClick={share} aria-label={tr("Partager ce classement", "Share this chart")}>
        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
      </Button>
    </>
  );
}

interface ChartListProps {
  tab: ChartTab;
  data: typeof EMPTY;
  tracks: PlayerTrack[];
}

function ChartList({ tab, data, tracks }: ChartListProps) {
  const { t, tr, language } = useI18n();
  const { user } = useAuth();
  const { play, track, isPlaying, togglePlay } = usePlayer();
  const { isLiked, toggleLike } = useLikedMixIds();
  const { openAddToPlaylist } = useAddToPlaylist();

  const like = (id: string) => {
    if (user) toggleLike(id);
    else toast.error(t("player.loginToLike"));
  };
  const playback = (item: PlayerTrack | null, queue?: PlayerTrack[]) => {
    const current = !!item && track?.id === item.id;
    return {
      current,
      playing: current && isPlaying,
      onPlay: item ? () => (current ? togglePlay() : play(item, queue)) : undefined,
    };
  };
  const plays = (count: number) => playsLabel(count, language);
  const artistLink = (artist: { slug: string; stageName: string }) => (
    <Link href={`/artists/${artist.slug}`} className="inline-block max-w-full truncate align-bottom leading-6 hover:text-white">{artist.stageName}</Link>
  );

  if (tab === "artists") {
    return data.artists.map((artist, i) => (
      <RankedRow
        key={artist.id}
        rank={i + 1}
        round
        title={artist.stageName}
        href={`/artists/${artist.slug}`}
        verified={artist.verified}
        imageUrl={artist.avatarUrl}
        subtitle={artist.topMix
          ? <Link href={`/mixes/${artist.topMix.slug}`} className="inline-block max-w-full truncate align-bottom leading-6 hover:text-white">{artist.topMix.title}</Link>
          : undefined}
        details={[artist.country ? countryName(artist.country, language) : "", `${formatCount(artist.followerCount)} ${tr("abonnés", "followers")}`]}
        plays={plays(artist.monthlyPlays ?? 0)}
        {...playback(topMixToPlayerTrack(artist))}
      />
    ));
  }

  const items = tab === "mixes" ? data.mixes : data.tracks;
  return items.map((item, i) => {
    const isMix = tab === "mixes";
    const playerTrack = isMix ? mixToPlayerTrack(item as MixSummary) : trackToPlayerTrack(item as TrackSummary);
    return (
      <RankedRow
        key={item.id}
        rank={i + 1}
        title={item.title}
        href={isMix ? `/mixes/${item.slug}` : undefined}
        imageUrl={item.coverUrl}
        subtitle={item.artist ? artistLink(item.artist) : undefined}
        details={[
          genreLabel(item.genre, language),
          [item.durationSec ? formatDuration(item.durationSec) : "", "bpm" in item && item.bpm ? `${item.bpm} BPM` : ""].filter(Boolean).join(", "),
        ]}
        plays={plays(item.playCount)}
        liked={isLiked(item.id)}
        onLike={() => like(item.id)}
        onAdd={() => openAddToPlaylist({
          id: item.id, type: isMix ? "mix" : "track", title: item.title, coverUrl: item.coverUrl, artistName: item.artist?.stageName,
        })}
        {...playback(playerTrack, tracks)}
      />
    );
  });
}

function ChartSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className={i < 3 ? "h-28 w-full" : "h-16 w-full"} />)}
    </div>
  );
}

function TrendingContent() {
  const { tr, language } = useI18n();
  const { tab, period, genre, update } = useChartFilters();
  const [search, setSearch] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["trending", period, genre, tab],
    queryFn: () => discoveryApi.trending({ period, genre: genre || undefined, type: tab, limit: CHART_SIZE }),
    staleTime: 3 * 60 * 1000,
  });

  const shown = useMemo(() => {
    const all = { ...EMPTY, ...data?.data };
    return {
      mixes: all.mixes.filter((m) => matches(search, m.title, m.artist.stageName, m.genre)),
      artists: all.artists.filter((a) => matches(search, a.stageName, a.country, ...a.genres)),
      tracks: all.tracks.filter((t) => matches(search, t.title, t.artist?.stageName, t.genre)),
    };
  }, [data, search]);

  const count = shown[tab].length;
  const tracks = useMemo(() => {
    if (tab === "artists") return playable(shown.artists.map(topMixToPlayerTrack));
    return playable(tab === "mixes" ? shown.mixes.map(mixToPlayerTrack) : shown.tracks.map(trackToPlayerTrack));
  }, [tab, shown]);

  return (
    <div className="page">
      <PageHeader
        title={tr("Le classement", "The chart")}
        description={tr("Les mixes, les DJ et les morceaux les plus écoutés sur AfroMix.", "The most played mixes, DJs and tracks on AfroMix.")}
        actions={<ChartActions tracks={tracks} />}
      />

      <Tabs
        label={tr("Type de classement", "Chart type")}
        active={tab}
        onChange={(id) => update({ tab: id })}
        tabs={[
          { id: "mixes", label: "Mixes" },
          { id: "artists", label: "DJ" },
          { id: "tracks", label: tr("Morceaux", "Tracks") },
        ]}
      />

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ChipRow label={tr("Période", "Period")}>
          {PERIODS.map((p) => (
            <Chip key={p.id} selected={period === p.id} onClick={() => update({ period: p.id })}>{tr(p.fr, p.en)}</Chip>
          ))}
        </ChipRow>
        <div className="sm:w-72">
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            aria-label={tr("Filtrer dans le classement", "Filter the chart")}
            placeholder={tr("Filtrer dans le classement", "Filter the chart")}
          />
        </div>
      </div>
      <ChipRow label="Genre" className="mb-8 mt-1">
        <Chip selected={!genre} onClick={() => update({ genre: "" })}>{tr("Tous les genres", "All genres")}</Chip>
        {CHART_GENRES.map((id) => (
          <Chip key={id} selected={genre === id} onClick={() => update({ genre: genre === id ? "" : id })}>{genreLabel(id, language)}</Chip>
        ))}
      </ChipRow>

      {isLoading ? (
        <ChartSkeleton />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : count === 0 ? (
        <EmptyState
          title={tr("Rien à classer ici", "Nothing to rank here")}
          description={tr("Essayez une autre période ou un autre genre.", "Try another period or another genre.")}
          action={genre || search ? { label: tr("Effacer les filtres", "Clear filters"), onClick: () => { setSearch(""); update({ genre: "" }); } } : undefined}
        />
      ) : (
        <ol className="border-b border-line"><ChartList tab={tab} data={shown} tracks={tracks} /></ol>
      )}
    </div>
  );
}

export default function TrendingPage() {
  return (
    <Suspense fallback={<div className="page"><ChartSkeleton /></div>}>
      <TrendingContent />
    </Suspense>
  );
}
