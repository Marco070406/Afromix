"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import type { ArtistSummary, MixSummary } from "@/types/api";
import { discoveryApi } from "@/app/(frontend)/lib/api/discovery";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { MixCard } from "@/app/(frontend)/components/cards/mix-card";
import { ArtistCard } from "@/app/(frontend)/components/cards/artist-card";
import { TrackRow } from "@/app/(frontend)/components/cards/track-row";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { Input } from "@/app/(frontend)/components/ui/input";
import { PageHeader, SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Select } from "@/app/(frontend)/components/ui/select";
import { MixCardSkeleton, ArtistCardSkeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { AFRICAN_CITIES, SUB_GENRES, countryName, genreLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { GENRES_WITH_ICONS } from "@/app/(frontend)/lib/genre-icons";

const COUNTRIES = ["NG", "CI", "ZA", "GH", "SN", "CM", "CD", "TG", "KE", "FR"];

const TYPES = [
  { id: "all", fr: "Tout", en: "All" },
  { id: "mixes", fr: "Mixes", en: "Mixes" },
  { id: "tracks", fr: "Morceaux", en: "Tracks" },
  { id: "artists", fr: "DJ", en: "DJs" },
];

type ExploreFilters = {
  q: string; type: string; genre: string; country: string; subGenre: string; city: string;
};

function buildExploreQuery(f: ExploreFilters): string {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.type !== "all") params.set("type", f.type);
  if (f.genre) params.set("genre", f.genre);
  if (f.country) params.set("country", f.country);
  if (f.subGenre) params.set("subGenre", f.subGenre);
  if (f.city) params.set("city", f.city);
  return params.toString();
}

// Comparaison indépendante de l'ordre des paramètres
const normalizeQuery = (query: string) => new URLSearchParams([...new URLSearchParams(query)].sort()).toString();

function ExploreContent() {
  const { tr, language } = useI18n();
  const searchParams = useSearchParams();
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [type, setType] = useState(searchParams.get("type") ?? "all");
  const [genre, setGenre] = useState(searchParams.get("genre") ?? "");
  const [country, setCountry] = useState(searchParams.get("country") ?? "");
  const [subGenre, setSubGenre] = useState(searchParams.get("subGenre") ?? "");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [debouncedQ, setDebouncedQ] = useState(q);

  // Navigation externe (lien genre/pays, retour arrière) : on reprend les filtres de l'URL.
  // Les changements d'URL issus de nos propres router.replace sont ignorés, sinon la
  // valeur "debouncée" écraserait les caractères tapés entre-temps.
  const paramsKey = searchParams.toString();
  const [prevParamsKey, setPrevParamsKey] = useState(paramsKey);
  if (paramsKey !== prevParamsKey) {
    setPrevParamsKey(paramsKey);
    const ownQuery = buildExploreQuery({ q: debouncedQ, type, genre, country, subGenre, city });
    if (normalizeQuery(paramsKey) !== normalizeQuery(ownQuery)) {
      const urlQ = searchParams.get("q") ?? "";
      setQ(urlQ);
      setDebouncedQ(urlQ);
      setType(searchParams.get("type") ?? "all");
      setGenre(searchParams.get("genre") ?? "");
      setCountry(searchParams.get("country") ?? "");
      setSubGenre(searchParams.get("subGenre") ?? "");
      setCity(searchParams.get("city") ?? "");
    }
  }

  // Sous-genre incompatible avec le genre choisi : on le retire
  if (genre && subGenre && !SUB_GENRES[genre]?.includes(subGenre)) {
    setSubGenre("");
  }

  // Même chose pour une ville hors du pays choisi
  const cities = AFRICAN_CITIES.filter((c) => !country || c.countryCode === country);
  if (country && city && !cities.some((c) => c.city === city)) {
    setCity("");
  }

  // Debounce search query
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQ(q), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [q]);

  // Sync URL state
  useEffect(() => {
    const newQuery = buildExploreQuery({ q: debouncedQ, type, genre, country, subGenre, city });
    if (normalizeQuery(newQuery) !== normalizeQuery(searchParams.toString())) {
      router.replace(`/explore${newQuery ? `?${newQuery}` : ""}`, { scroll: false });
    }
  }, [debouncedQ, type, genre, country, subGenre, city, router, searchParams]);

  const hasSearchText = debouncedQ.trim().length >= 1;

  // 1. Text Search Query (when user types)
  const { data: searchData, isLoading: searchLoading } = useQuery({
    queryKey: ["search", debouncedQ, type, genre, country, subGenre, city],
    queryFn: () =>
      discoveryApi.search({
        q: debouncedQ,
        type: type as "all",
        genre: genre || undefined,
        country: country || undefined,
        subGenre: subGenre || undefined,
        city: city || undefined,
        pageSize: 20,
      }),
    enabled: hasSearchText,
    staleTime: 30_000,
  });

  // 2. Filtered Listing Query (when browsing with filters, without text query)
  const { data: filteredMixesData, isLoading: mixesLoading } = useQuery({
    queryKey: ["explore-mixes", genre, subGenre, country, city],
    queryFn: () =>
      mixesApi.list({
        genre: genre || undefined,
        subGenre: subGenre || undefined,
        country: country || undefined,
        city: city || undefined,
        pageSize: 24,
      }),
    enabled: !hasSearchText && type !== "artists",
    staleTime: 60_000,
  });

  const { data: filteredArtistsData, isLoading: artistsLoading } = useQuery({
    queryKey: ["explore-artists", genre, subGenre, country, city],
    queryFn: () =>
      artistsApi.list({
        genre: genre || undefined,
        subGenre: subGenre || undefined,
        country: country || undefined,
        city: city || undefined,
        pageSize: 16,
      }),
    enabled: !hasSearchText && (type === "all" || type === "artists"),
    staleTime: 60_000,
  });

  const searchResults = searchData?.data;
  const filteredMixes = filteredMixesData?.data ?? [];
  const filteredArtists = filteredArtistsData?.data ?? [];
  const showMixes = type === "all" || type === "mixes";
  const showArtists = type === "all" || type === "artists";
  const currentSubGenres = genre ? SUB_GENRES[genre] ?? [] : [];

  const place = city || (country && countryName(country, language));
  const mixTitle = [subGenre || (genre && genreLabel(genre, language)), place].filter(Boolean).join(", ")
    || tr("Mixes du moment", "Trending mixes");
  const hasActiveFilters = !!(genre || country || subGenre || city);
  const nothingFound = !searchResults
    || (searchResults.mixes.length === 0 && searchResults.artists.length === 0 && searchResults.tracks.length === 0);

  const clearAllFilters = () => {
    setQ("");
    setDebouncedQ("");
    setGenre("");
    setCountry("");
    setSubGenre("");
    setCity("");
  };

  return (
    <div className="page">
      <PageHeader
        title={tr("Explorer", "Explore")}
        description={tr("Cherchez un mix ou un DJ, par genre, par pays ou par ville.", "Search mixes and DJs, by genre, country or city.")}
        actions={hasActiveFilters && (
          <Button variant="secondary" onClick={clearAllFilters}>
            <X className="h-4 w-4" />
            {tr("Effacer les filtres", "Clear filters")}
          </Button>
        )}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_14rem_14rem]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-5 w-5" />}
            aria-label={tr("Rechercher un mix ou un DJ", "Search mixes or DJs")}
            placeholder={tr("Un titre, un DJ, un mot-clé", "A title, a DJ, a keyword")}
            className="h-12 text-base"
          />
        </div>
        <Select value={country} onChange={(e) => setCountry(e.target.value)} aria-label={tr("Pays", "Country")} className="h-12">
          <option value="">{tr("Tous les pays", "All countries")}</option>
          {COUNTRIES.map((code) => <option key={code} value={code}>{countryName(code, language)}</option>)}
        </Select>
        <Select value={city} onChange={(e) => setCity(e.target.value)} aria-label={tr("Ville", "City")} className="h-12">
          <option value="">{tr("Toutes les villes", "All cities")}</option>
          {cities.map((c) => (
            <option key={c.city} value={c.city}>{country ? c.city : `${c.city} (${countryName(c.countryCode, language)})`}</option>
          ))}
        </Select>
      </div>

      <ChipRow label="Genre" className="mt-4">
        <Chip selected={!genre} onClick={() => { setGenre(""); setSubGenre(""); }}>{tr("Tous les genres", "All genres")}</Chip>
        {GENRES_WITH_ICONS.map((g) => (
          <Chip key={g.id} selected={genre === g.id} onClick={() => { setGenre(genre === g.id ? "" : g.id); setSubGenre(""); }}>
            {g.name}
          </Chip>
        ))}
      </ChipRow>
      {currentSubGenres.length > 0 && (
        <ChipRow label={tr("Sous-genre", "Sub-genre")} className="animate-slide-down">
          {currentSubGenres.map((sg) => (
            <Chip key={sg} selected={sg === subGenre} onClick={() => setSubGenre(sg === subGenre ? "" : sg)} className="bg-transparent px-3 hover:bg-surface-2 aria-pressed:bg-white">
              {sg}
            </Chip>
          ))}
        </ChipRow>
      )}

      <Tabs
        label={tr("Type de contenu", "Content type")}
        className="mb-8 mt-6"
        active={type}
        onChange={setType}
        tabs={TYPES.map((item) => ({ id: item.id, label: tr(item.fr, item.en) }))}
      />

      {hasSearchText ? (
        searchLoading ? (
          <MixGridSkeleton />
        ) : nothingFound ? (
          <EmptyState
            title={tr(`Rien pour « ${debouncedQ} »`, `Nothing for "${debouncedQ}"`)}
            description={tr("Vérifiez l'orthographe ou retirez un filtre.", "Check the spelling or remove a filter.")}
            action={{ label: tr("Effacer la recherche", "Clear search"), onClick: clearAllFilters }}
          />
        ) : (
          <div className="space-y-14">
            {showMixes && searchResults.mixes.length > 0 && (
              <section>
                <SectionHeader title="Mixes" />
                <MixGrid mixes={searchResults.mixes} />
              </section>
            )}
            {(type === "all" || type === "tracks") && searchResults.tracks.length > 0 && (
              <section>
                <SectionHeader title={tr("Morceaux", "Tracks")} />
                {searchResults.tracks.map((track, i) => <TrackRow key={track.id} track={track} index={i + 1} />)}
              </section>
            )}
            {showArtists && searchResults.artists.length > 0 && (
              <section>
                <SectionHeader title="DJ" />
                <ArtistGrid artists={searchResults.artists} />
              </section>
            )}
          </div>
        )
      ) : (
        <div className="space-y-14">
          {type !== "artists" && (
            <section>
              <SectionHeader title={mixTitle} />
              {mixesLoading ? (
                <MixGridSkeleton />
              ) : filteredMixes.length > 0 ? (
                <MixGrid mixes={filteredMixes} />
              ) : (
                <EmptyState
                  title={tr("Aucun mix pour ce filtre", "No mixes for this filter")}
                  description={tr("Vous êtes DJ ? Publiez le premier.", "Are you a DJ? Upload the first one.")}
                  action={{ label: tr("Envoyer un mix", "Upload a mix"), onClick: () => router.push("/upload") }}
                />
              )}
            </section>
          )}
          {showArtists && (artistsLoading || filteredArtists.length > 0) && (
            <section>
              <SectionHeader title={place ? tr(`DJ, ${place}`, `DJs, ${place}`) : tr("Des DJ à suivre", "DJs to follow")} />
              {artistsLoading ? (
                <div className={ARTIST_GRID}>{Array.from({ length: 6 }, (_, i) => <ArtistCardSkeleton key={i} />)}</div>
              ) : (
                <ArtistGrid artists={filteredArtists} />
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

const MIX_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";
const ARTIST_GRID = "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6";

function MixGrid({ mixes }: { mixes: MixSummary[] }) {
  return <div className={MIX_GRID}>{mixes.map((mix) => <MixCard key={mix.id} mix={mix} queue={mixes} />)}</div>;
}

function MixGridSkeleton() {
  return <div className={MIX_GRID}>{Array.from({ length: 10 }, (_, i) => <MixCardSkeleton key={i} />)}</div>;
}

function ArtistGrid({ artists }: { artists: ArtistSummary[] }) {
  return <div className={ARTIST_GRID}>{artists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</div>;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="page"><MixGridSkeleton /></div>}>
      <ExploreContent />
    </Suspense>
  );
}
