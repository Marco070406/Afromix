"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { ArtistCard } from "@/app/(frontend)/components/cards/artist-card";
import { MixCard } from "@/app/(frontend)/components/cards/mix-card";
import { HomeHero, HomeHeroSkeleton } from "@/app/(frontend)/components/homepage/home-hero";
import { TopMonthlyDjs } from "@/app/(frontend)/components/homepage/top-monthly-djs";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { ArtistCardSkeleton, MixCardSkeleton } from "@/app/(frontend)/components/ui/skeleton";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { countryName } from "@/app/(frontend)/lib/utils";

const COUNTRY_CODES = ["TG", "GH", "NG", "CI", "SN", "CM", "ZA", "KE"];
const MIN_5 = 5 * 60 * 1000;
const MIX_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-5";

/** Taille du nom d'un genre : plus il compte de titres, plus il est grand, comme sur une affiche. */
function lineupSize(total: number, max: number): string {
  const share = max > 0 ? total / max : 0;
  if (share > 0.66) return "text-6xl sm:text-8xl";
  if (share > 0.33) return "text-5xl sm:text-7xl";
  return "text-4xl sm:text-5xl";
}

export function HomepageClient() {
  const { t, language } = useI18n();

  const trending = useQuery({
    queryKey: ["trending", "home"],
    queryFn: () => discoveryApi.trending({ period: "7d", type: "mixes", limit: 10 }),
    staleTime: MIN_5,
  });
  const artists = useQuery({
    queryKey: ["artists", "popular"],
    queryFn: () => discoveryApi.popular({ type: "artists", limit: 8 }),
    staleTime: 2 * MIN_5,
  });
  const releases = useQuery({
    queryKey: ["new-releases", "home"],
    queryFn: () => discoveryApi.newReleases({ days: 30, type: "mixes", limit: 6 }),
    staleTime: MIN_5,
  });
  const genresQuery = useQuery({
    queryKey: ["genres"],
    queryFn: () => discoveryApi.genres(),
    staleTime: 6 * MIN_5,
  });
  const monthlyDjs = useQuery({
    queryKey: ["trending-djs-monthly"],
    queryFn: () => discoveryApi.trending({ type: "artists", period: "30d", limit: 5 }),
    staleTime: MIN_5,
  });

  const ranking = trending.data?.data?.mixes ?? [];
  const heroMix = ranking[0];
  const followers = ranking.slice(1, 7);
  const popularArtists = (artists.data?.data?.artists ?? []).slice(0, 6);
  const newMixes = releases.data?.data?.mixes ?? [];
  const genres = (genresQuery.data?.data ?? []).filter((g) => g.total > 0).slice(0, 8);
  const maxGenre = Math.max(0, ...genres.map((g) => g.total));

  return (
    <div className="page space-y-16 lg:space-y-20">
      {trending.isLoading ? (
        <HomeHeroSkeleton />
      ) : trending.error ? (
        <ErrorState message={t("hero.error")} onRetry={() => trending.refetch()} />
      ) : heroMix ? (
        <HomeHero mix={heroMix} queue={ranking} />
      ) : (
        <h1 className="type-poster text-5xl text-white sm:text-7xl">AfroMix</h1>
      )}

      {(trending.isLoading || followers.length > 0) && (
        <section>
          <SectionHeader title={t("section.trending")} href="/trending" linkText={t("btn.viewAll")} />
          <div className={MIX_GRID}>
            {trending.isLoading
              ? Array.from({ length: 6 }, (_, i) => <MixCardSkeleton key={i} />)
              : followers.map((mix, i) => <MixCard key={mix.id} mix={mix} queue={ranking} rank={i + 2} />)}
          </div>
        </section>
      )}

      <TopMonthlyDjs artists={monthlyDjs.data?.data?.artists ?? []} isLoading={monthlyDjs.isLoading} />

      {genres.length > 0 && (
        <section>
          <SectionHeader title={t("section.genres")} href="/explore" linkText={t("btn.viewAll")} />
          <ul className="flex flex-wrap items-baseline gap-x-8 gap-y-3 sm:gap-x-12">
            {genres.map((genre) => (
              <li key={genre.id}>
                <Link href={`/explore?genre=${genre.id}`} className="group inline-flex items-start gap-1.5 text-white/90 hover:text-purple-300">
                  <span className={`type-poster ${lineupSize(genre.total, maxGenre)}`}>{genre.label}</span>
                  <span className="pt-0.5 text-sm font-medium text-subtle tabular-nums group-hover:text-purple-300">
                    {genre.total}
                    <span className="sr-only"> {t("common.tracks")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(releases.isLoading || newMixes.length > 0) && (
        <section>
          <SectionHeader title={t("section.newMixes")} href="/explore" linkText={t("btn.viewAll")} />
          <div className={MIX_GRID}>
            {releases.isLoading
              ? Array.from({ length: 6 }, (_, i) => <MixCardSkeleton key={i} />)
              : newMixes.map((mix) => <MixCard key={mix.id} mix={mix} queue={newMixes} />)}
          </div>
        </section>
      )}

      {(artists.isLoading || popularArtists.length > 0) && (
        <section>
          <SectionHeader title={t("section.popularDjs")} href="/artists" linkText={t("btn.viewAll")} />
          <div className={MIX_GRID}>
            {artists.isLoading
              ? Array.from({ length: 6 }, (_, i) => <ArtistCardSkeleton key={i} />)
              : popularArtists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}
          </div>
        </section>
      )}

      <nav aria-label={t("section.countries")}>
        <SectionHeader
          title={t("section.countries")}
        />
        <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
          {COUNTRY_CODES.map((code) => (
            <li key={code}>
              <Link
                href={`/explore?country=${code}`}
                className="block border-t border-line py-3.5 font-medium text-zinc-200 hover:border-brand hover:text-white"
              >
                {countryName(code, language)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
