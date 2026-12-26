"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { ArtistCard } from "@/app/(frontend)/components/cards/artist-card";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Select } from "@/app/(frontend)/components/ui/select";
import { ArtistCardSkeleton } from "@/app/(frontend)/components/ui/skeleton";
import { GENRE_LABELS, countryName } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const COUNTRIES = ["CI", "NG", "GH", "ZA", "CM", "SN", "CD", "KE", "TZ", "BJ", "TG", "BF", "ML", "GN"];
const GRID = "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6";

export default function ArtistsPage() {
  const { tr, language } = useI18n();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [country, setCountry] = useState(searchParams.get("country") ?? "");
  const [genre, setGenre] = useState(searchParams.get("genre") ?? "");

  useEffect(() => {
    const p = new URLSearchParams();
    if (country) p.set("country", country);
    if (genre) p.set("genre", genre);
    router.replace(`/artists?${p}`, { scroll: false });
  }, [country, genre, router]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["artists", country, genre],
    queryFn: () => artistsApi.list({ country: country || undefined, genre: genre || undefined, pageSize: 40 }),
    staleTime: 5 * 60 * 1000,
  });

  const artists = data?.data ?? [];
  const clear = () => { setCountry(""); setGenre(""); };

  return (
    <div className="page">
      <PageHeader
        title={tr("Les DJ", "The DJs")}
        description={tr("Suivez ceux qui vous font danser, ou contactez-les pour votre soirée.", "Follow the ones who make you dance, or book them for your night.")}
        actions={
          <div className="w-full sm:w-56">
            <Select value={country} onChange={(e) => setCountry(e.target.value)} aria-label={tr("Pays", "Country")}>
              <option value="">{tr("Tous les pays", "All countries")}</option>
              {COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c, language)}</option>)}
            </Select>
          </div>
        }
      />

      <ChipRow label="Genre" className="mb-10">
        <Chip selected={!genre} onClick={() => setGenre("")}>{tr("Tous les genres", "All genres")}</Chip>
        {Object.entries(GENRE_LABELS).filter(([id]) => id !== "OTHER").map(([id, label]) => (
          <Chip key={id} selected={id === genre} onClick={() => setGenre(id === genre ? "" : id)}>{label}</Chip>
        ))}
      </ChipRow>

      {isLoading ? (
        <div className={GRID}>{Array.from({ length: 12 }, (_, i) => <ArtistCardSkeleton key={i} />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : artists.length > 0 ? (
        <div className={GRID}>{artists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</div>
      ) : (
        <EmptyState
          title={tr("Aucun DJ pour ces filtres", "No DJs for these filters")}
          description={tr("Essayez un autre pays ou un autre genre.", "Try another country or genre.")}
          action={{ label: tr("Effacer les filtres", "Clear filters"), onClick: clear }}
        />
      )}
    </div>
  );
}
