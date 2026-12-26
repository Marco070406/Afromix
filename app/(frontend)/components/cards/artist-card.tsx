"use client";

import Link from "next/link";
import Image from "next/image";
import { Headphones } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ArtistSummary } from "@/types/api";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { VerifiedBadge } from "@/app/(frontend)/components/ui/verified-badge";
import { countryName, formatCount, genreLabel, cn } from "@/app/(frontend)/lib/utils";

interface ArtistCardProps {
  artist: ArtistSummary;
  isFollowing?: boolean;
}

export function ArtistCard({ artist, isFollowing: initialFollowing }: ArtistCardProps) {
  const { user } = useAuth();
  const { t, tr, language } = useI18n();
  const queryClient = useQueryClient();

  const { data: followsData } = useQuery({
    queryKey: ["follows", user?.id, "following-ids"],
    queryFn: async () => {
      if (!user) return [];
      const res = await socialApi.getUserFollows(user.id, "following", 1);
      return (res.data ?? []).map((f) => f.user.id);
    },
    enabled: !!user && initialFollowing === undefined,
    staleTime: 60 * 1000,
  });

  const isFollowed = initialFollowing !== undefined
    ? initialFollowing
    : (followsData ? followsData.includes(artist.userId || artist.id) : false);

  // null = pas encore d'action locale : on suit l'état serveur
  const [followOverride, setFollowOverride] = useState<boolean | null>(null);
  const following = followOverride ?? isFollowed;
  const [imgErr, setImgErr] = useState(false);

  const followMutation = useMutation({
    mutationFn: () => socialApi.toggleFollow(artist.userId || artist.id),
    onSuccess: (res) => {
      setFollowOverride(res.data.following);
      queryClient.invalidateQueries({ queryKey: ["artist", artist.slug] });
      queryClient.invalidateQueries({ queryKey: ["follows"] });
      queryClient.invalidateQueries({ queryKey: ["follows", user?.id, "following-ids"] });
    },
    onError: () => toast.error(tr("Erreur", "Error")),
  });

  const handleFollow = () => {
    if (!user) { toast.error(t("player.loginToFollow")); return; }
    followMutation.mutate();
  };

  const meta = [
    artist.country ? countryName(artist.country, language) : null,
    artist.genres[0] ? genreLabel(artist.genres[0], language) : null,
  ].filter(Boolean).join(", ");

  return (
    <article className="group flex min-w-0 flex-col items-center gap-3 text-center">
      <Link href={`/artists/${artist.slug}`} tabIndex={-1} aria-hidden className="block w-full max-w-44">
        <div className="relative aspect-square w-full overflow-hidden rounded-full bg-surface-3">
          {artist.avatarUrl && !imgErr ? (
            <Image
              src={artist.avatarUrl}
              alt=""
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              sizes="176px"
              onError={() => setImgErr(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Headphones className="h-10 w-10 text-subtle" />
            </div>
          )}
        </div>
      </Link>

      <div className="w-full min-w-0">
        <p className="flex items-center justify-center gap-1 text-base font-semibold text-white">
          <Link href={`/artists/${artist.slug}`} className="truncate hover:underline underline-offset-2">{artist.stageName}</Link>
          {artist.verified && <VerifiedBadge />}
        </p>
        <p className="truncate text-sm text-muted">{meta}</p>
        <p className="text-xs text-subtle tabular-nums">
          {formatCount(artist.followerCount)} {t("common.followers")}
        </p>
        {artist.availableForBooking && (
          <p className="mt-1 text-xs font-medium text-gold">{tr("Disponible en booking", "Open to bookings")}</p>
        )}
      </div>

      <button
        type="button"
        onClick={handleFollow}
        disabled={followMutation.isPending}
        aria-pressed={following}
        aria-label={following ? tr(`Ne plus suivre ${artist.stageName}`, `Unfollow ${artist.stageName}`) : tr(`Suivre ${artist.stageName}`, `Follow ${artist.stageName}`)}
        className={cn(
          "mt-auto h-9 rounded-full border px-5 text-sm font-semibold active:scale-[0.97]",
          following
            ? "border-line text-muted hover:border-red-500/40 hover:text-red-400"
            : "border-line-strong text-white hover:border-white/40 hover:bg-white/[0.06]"
        )}
      >
        {following ? t("btn.following") : t("btn.follow")}
      </button>
    </article>
  );
}
