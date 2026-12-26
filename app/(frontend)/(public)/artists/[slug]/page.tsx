"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Check, Pencil, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { Button } from "@/app/(frontend)/components/ui/button";
import { MixCard } from "@/app/(frontend)/components/cards/mix-card";
import { ArtistCard } from "@/app/(frontend)/components/cards/artist-card";
import { Skeleton, MixCardSkeleton } from "@/app/(frontend)/components/ui/skeleton";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { ArtistAbout } from "@/app/(frontend)/components/artists/artist-about";
import { ArtistBooking } from "@/app/(frontend)/components/artists/artist-booking";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { VerifiedBadge } from "@/app/(frontend)/components/ui/verified-badge";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { countryName, formatCount, genreLabel } from "@/app/(frontend)/lib/utils";
import { ReportButton } from "@/app/(frontend)/components/reports/report-button";
import { BookingInquiryModal } from "@/app/(frontend)/components/artists/booking-inquiry-modal";

const MIX_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export default function ArtistPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { language, tr } = useI18n();
  const queryClient = useQueryClient();
  // null = pas encore d'action locale : on suit l'état serveur
  const [followOverride, setFollowOverride] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<"mixes" | "booking" | "about">("mixes");
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bannerErr, setBannerErr] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["artist", slug],
    queryFn: () => artistsApi.getBySlug(slug),
    enabled: !!slug,
  });

  const following = followOverride ?? data?.data?.isFollowing ?? false;

  const { data: mixesData, isLoading: mixesLoading } = useQuery({
    queryKey: ["artist-mixes", slug],
    queryFn: () => artistsApi.getMixes(slug),
    enabled: !!slug,
  });

  const { data: similarData } = useQuery({
    queryKey: ["similar-artists", slug],
    queryFn: () => discoveryApi.similarArtists(slug, 6),
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
  });

  const followMutation = useMutation({
    mutationFn: () => socialApi.toggleFollow(artist!.userId || artist!.id),
    onSuccess: (res) => {
      setFollowOverride(res.data.following);
      queryClient.invalidateQueries({ queryKey: ["artist", slug] });
    },
    onError: () => toast.error(tr("Impossible de suivre ce DJ", "Could not follow this DJ")),
  });

  const handleShare = async () => {
    const url = `${window.location.origin}/artists/${slug}`;
    if (navigator.share) {
      navigator.share({ title: artist?.stageName ?? "", url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tr("Lien copié", "Link copied"));
    } catch {
      toast.error(tr("Impossible de copier le lien", "Could not copy the link"));
    }
  };

  if (isLoading) {
    return (
      <div aria-hidden>
        <div className="h-56 animate-pulse bg-surface sm:h-80" />
        <div className="page">
          <Skeleton className="-mt-24 h-32 w-32 rounded-full" />
          <Skeleton className="mt-5 h-16 w-80 max-w-full" />
          <Skeleton className="mt-3 h-5 w-56" />
        </div>
      </div>
    );
  }

  if (error || !data?.data) {
    return (
      <div className="page">
        <ErrorState title={tr("DJ introuvable", "DJ not found")} onRetry={() => refetch()} />
      </div>
    );
  }

  const artist = data.data;
  const mixes = mixesData?.data ?? [];
  const similar = similarData?.data ?? [];
  const isOwner = !!user && user.id === artist.userId;
  const place = [artist.city, artist.country && countryName(artist.country, language)].filter(Boolean).join(", ");
  const genres = artist.genres.map((g) => genreLabel(g, language)).join(", ");

  return (
    <div>
      <div className="relative h-56 overflow-hidden bg-surface sm:h-80">
        {artist.bannerUrl && !bannerErr && (
          <Image src={artist.bannerUrl} alt="" fill priority sizes="100vw" className="object-cover" onError={() => setBannerErr(true)} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/30 to-transparent" />
      </div>

      <div className="page relative">
        <header className="-mt-28 mb-10 sm:-mt-36">
          <Avatar src={artist.avatarUrl} name={artist.stageName} size={160} priority className="h-28 w-28 text-5xl ring-4 ring-bg sm:h-40 sm:w-40" />
          <h1 className="type-poster mt-5 break-words text-6xl text-white sm:text-8xl">
            {artist.stageName}
            {artist.verified && <VerifiedBadge className="ml-3 align-middle text-3xl sm:text-4xl" />}
          </h1>
          {(place || genres) && <p className="mt-3 text-base text-zinc-200 sm:text-lg">{[place, genres].filter(Boolean).join(". ")}</p>}
          <p className="mt-1 text-sm text-muted tabular-nums sm:text-base">
            {formatCount(artist.followerCount)} {tr("abonnés", "followers")}, {artist.mixCount} {artist.mixCount > 1 ? "mixes" : "mix"}
          </p>
          {artist.availableForBooking && (
            <p className="mt-2 text-sm font-semibold text-gold">{tr("Disponible en booking", "Available for booking")}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {isOwner ? (
              <Link href="/dashboard/profile" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-gradient px-5 text-sm font-semibold text-white active:scale-[0.97]">
                <Pencil className="h-4 w-4" />
                {tr("Modifier mon profil DJ", "Edit my DJ profile")}
              </Link>
            ) : (
              <>
                <Button onClick={() => setIsBookingModalOpen(true)}>{tr("Contacter ou réserver", "Contact or book")}</Button>
                {user && (
                  <Button onClick={() => followMutation.mutate()} variant="secondary" isLoading={followMutation.isPending} aria-pressed={following}>
                    {following && <Check className="h-4 w-4" />}
                    {following ? tr("Suivi", "Following") : tr("Suivre", "Follow")}
                  </Button>
                )}
              </>
            )}
            <Button variant="secondary" size="icon" onClick={handleShare} aria-label={tr("Partager ce profil", "Share this profile")}>
              <Share2 className="h-4 w-4" />
            </Button>
            <ReportButton targetType="USER" targetId={artist.userId} targetLabel={artist.stageName} ownerId={artist.userId} />
          </div>
        </header>

        <Tabs
          label={tr("Profil du DJ", "DJ profile")}
          className="mb-8"
          active={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "mixes", label: "Mixes", count: artist.mixCount },
            { id: "booking", label: "Booking" },
            { id: "about", label: tr("À propos", "About") },
          ]}
        />

        {activeTab === "mixes" && (
          mixesLoading ? (
            <div className={MIX_GRID}>{Array.from({ length: 5 }, (_, i) => <MixCardSkeleton key={i} />)}</div>
          ) : mixes.length > 0 ? (
            <div className={MIX_GRID}>{mixes.map((mix) => <MixCard key={mix.id} mix={mix} queue={mixes} showArtist={false} />)}</div>
          ) : (
            <EmptyState
              title={tr("Aucun mix pour l'instant", "No mixes yet")}
              description={tr("Suivez ce DJ pour être prévenu du prochain.", "Follow this DJ to hear about the next one.")}
            />
          )
        )}
        {activeTab === "booking" && <ArtistBooking artist={artist} onOpenForm={() => setIsBookingModalOpen(true)} />}
        {activeTab === "about" && <ArtistAbout artist={artist} />}

        {similar.length > 0 && (
          <section className="mt-20">
            <SectionHeader title={tr("Dans le même esprit", "In the same spirit")} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
              {similar.map((a) => <ArtistCard key={a.id} artist={a} />)}
            </div>
          </section>
        )}
      </div>

      <BookingInquiryModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        artistSlug={artist.slug}
        artistStageName={artist.stageName}
        artistAvatarUrl={artist.avatarUrl}
      />
    </div>
  );
}
