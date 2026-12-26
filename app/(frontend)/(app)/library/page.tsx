"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { playlistsApi } from "@/app/(frontend)/lib/api/playlists";
import { MixCard } from "@/app/(frontend)/components/cards/mix-card";
import { ArtistCard } from "@/app/(frontend)/components/cards/artist-card";
import { PlaylistRow } from "@/app/(frontend)/components/playlists/playlist-row";
import { ArtistCardSkeleton, MixCardSkeleton, Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { PageHeader, SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import type { ArtistSummary, MixSummary } from "@/types/api";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type Tab = "likes" | "follows" | "playlists";

const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";
const SKELETON_COUNT = 5;

/** Mixes conseillés sous un onglet encore vide. */
function SuggestedMixes({ title, mixes }: { title: string; mixes: MixSummary[] }) {
  if (mixes.length === 0) return null;
  return (
    <section className="mt-12">
      <SectionHeader title={title} />
      <div className={GRID}>{mixes.slice(0, 4).map((mix) => <MixCard key={mix.id} mix={mix} />)}</div>
    </section>
  );
}

export default function LibraryPage() {
  const { tr } = useI18n();
  const router = useRouter();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("likes");

  // User likes
  const { data: likesData, isLoading: likesLoading } = useQuery({
    queryKey: ["likes", user?.id],
    queryFn: () => socialApi.getUserLikes(user!.id, "MIX"),
    enabled: !!user && tab === "likes",
  });

  // User follows
  const { data: followsData, isLoading: followsLoading } = useQuery({
    queryKey: ["follows", user?.id, "following"],
    queryFn: () => socialApi.getUserFollows(user!.id, "following"),
    enabled: !!user && tab === "follows",
  });

  // User playlists
  const { data: playlistsData, isLoading: playlistsLoading } = useQuery({
    queryKey: ["playlists", user?.id],
    queryFn: () => playlistsApi.list({ userId: user?.id }),
    enabled: !!user && tab === "playlists",
  });

  // Recommendations: Trending mixes (displayed when likes/playlists are empty)
  const { data: trendingData } = useQuery({
    queryKey: ["discovery", "trending", "library-fallback"],
    queryFn: () => discoveryApi.trending({ limit: 4 }),
    staleTime: 5 * 60 * 1000,
  });

  // Recommendations: Popular artists (displayed when follows are empty)
  const { data: popularData } = useQuery({
    queryKey: ["discovery", "popular", "library-fallback"],
    queryFn: () => discoveryApi.popular({ limit: 4 }),
    staleTime: 5 * 60 * 1000,
  });

  const likedMixes = (likesData?.data ?? [])
    .filter((l) => l.mix)
    .map((l) => l.mix!) as MixSummary[];

  const followedArtists = (followsData?.data ?? [])
    .filter((f) => f.user.artistProfile)
    .map(
      (f) =>
        ({
          id: f.user.artistProfile!.id,
          userId: f.user.id,
          slug: f.user.artistProfile!.slug,
          stageName: f.user.artistProfile!.stageName,
          avatarUrl: f.user.avatarUrl,
          country: null,
          verified: f.user.artistProfile!.verified,
          followerCount: 0,
          genres: [],
        }) as ArtistSummary
    );

  const userPlaylists = playlistsData?.data ?? [];
  const suggestedMixes = trendingData?.data?.mixes ?? [];
  const suggestedArtists = popularData?.data?.artists ?? [];

  return (
    <RequireAuth>
      <div className="page">
        <PageHeader
          title={tr("Bibliothèque", "Library")}
          actions={tab === "playlists" && (
            <Button variant="secondary" onClick={() => router.push("/playlists")}>{tr("Gérer mes playlists", "Manage my playlists")}</Button>
          )}
        />
        <Tabs
          label={tr("Ma bibliothèque", "My library")}
          tabs={[
            { id: "likes", label: tr("Mixes aimés", "Liked mixes") },
            { id: "follows", label: tr("DJ suivis", "Followed DJs") },
            { id: "playlists", label: "Playlists" },
          ]}
          active={tab}
          onChange={setTab}
          className="mb-8"
        />

        {tab === "likes" && (likesLoading ? (
          <div className={GRID}>{Array.from({ length: SKELETON_COUNT }, (_, i) => <MixCardSkeleton key={i} />)}</div>
        ) : likedMixes.length > 0 ? (
          <div className={GRID}>{likedMixes.map((mix) => <MixCard key={mix.id} mix={mix} />)}</div>
        ) : (
          <>
            <EmptyState
              title={tr("Aucun mix aimé pour le moment", "No liked mixes yet")}
              description={tr("Touchez le cœur d'un mix pour le retrouver ici.", "Tap the heart on a mix to find it here.")}
              action={{ label: tr("Explorer les mixes", "Explore mixes"), onClick: () => router.push("/explore") }}
            />
            <SuggestedMixes title={tr("Les plus écoutés en ce moment", "Most played right now")} mixes={suggestedMixes} />
          </>
        ))}

        {tab === "follows" && (followsLoading ? (
          <div className={GRID}>{Array.from({ length: SKELETON_COUNT }, (_, i) => <ArtistCardSkeleton key={i} />)}</div>
        ) : followedArtists.length > 0 ? (
          <div className={GRID}>{followedArtists.map((a) => <ArtistCard key={a.id} artist={a} isFollowing />)}</div>
        ) : (
          <>
            <EmptyState
              title={tr("Vous ne suivez aucun DJ", "You're not following any DJs")}
              description={tr("Suivez un DJ pour être prévenu de chaque nouveau mix.", "Follow a DJ to hear about every new mix.")}
              action={{ label: tr("Voir tous les DJ", "See all DJs"), onClick: () => router.push("/artists") }}
            />
            {suggestedArtists.length > 0 && (
              <section className="mt-12">
                <SectionHeader title={tr("Les DJ les plus suivis", "Most followed DJs")} />
                <div className={GRID}>{suggestedArtists.slice(0, 4).map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</div>
              </section>
            )}
          </>
        ))}

        {tab === "playlists" && (playlistsLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
        ) : userPlaylists.length > 0 ? (
          <ul className="border-b border-line">{userPlaylists.map((pl) => <PlaylistRow key={pl.id} playlist={pl} />)}</ul>
        ) : (
          <>
            <EmptyState
              title={tr("Aucune playlist", "No playlists")}
              description={tr("Rassemblez vos mixes et morceaux préférés, puis partagez-les.", "Gather your favourite mixes and tracks, then share them.")}
              action={{ label: tr("Créer une playlist", "Create a playlist"), onClick: () => router.push("/playlists") }}
            />
            <SuggestedMixes title={tr("Des mixes à y ajouter", "Mixes to add")} mixes={suggestedMixes} />
          </>
        ))}
      </div>
    </RequireAuth>
  );
}
