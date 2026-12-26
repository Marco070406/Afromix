"use client";

import { BarList } from "@/app/(frontend)/components/analytics/bar-list";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import type { AudienceData } from "@/app/(frontend)/lib/api/analytics";
import { cn, countryName, formatCount } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const MAX_COUNTRIES = 6;
const MAX_CITIES = 8;
const HOUR_LABEL_STEP = 3;

interface AudienceTabProps {
  audience?: AudienceData;
  loading: boolean;
}

/** L'API renvoie un code (« CI ») ou un nom déjà lisible. */
function placeCountry(value: string, language: "fr" | "en"): string {
  return value.length === 2 ? countryName(value, language) : value;
}

export function GeographyTab({ audience, loading }: AudienceTabProps) {
  const { language, tr } = useI18n();
  if (loading) return <Skeleton className="h-64 w-full" />;
  const countries = audience?.byCountry.slice(0, MAX_COUNTRIES) ?? [];
  const cities = audience?.byCity?.slice(0, MAX_CITIES) ?? [];
  const empty = <p className="border-t border-line pt-4 text-sm text-muted">{tr("Pas encore de données pour cette période.", "No data for this period yet.")}</p>;

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section>
        <SectionHeader title={tr("Pays", "Countries")} />
        {countries.length > 0
          ? <BarList items={countries.map((c) => ({ id: c.country, label: placeCountry(c.country, language), plays: c.plays, pct: c.pct }))} />
          : empty}
      </section>
      <section>
        <SectionHeader title={tr("Villes", "Cities")} />
        {cities.length > 0
          ? <BarList items={cities.map((c) => ({ id: `${c.city}-${c.country}`, label: c.city, detail: placeCountry(c.country, language), plays: c.plays, pct: c.pct }))} />
          : empty}
      </section>
    </div>
  );
}

/** Les 24 heures en dents de peigne ; l'heure de pointe est en or. */
export function HoursTab({ audience, loading }: AudienceTabProps) {
  const { language, tr } = useI18n();
  if (loading) return <Skeleton className="h-64 w-full" />;
  const hours = audience?.peakHours ?? [];
  const max = Math.max(...hours.map((h) => h.plays), 0);
  const peak = max > 0 ? hours.find((h) => h.plays === max) : undefined;
  const formatHour = (hour: number) => (language === "fr" ? `${hour} h` : `${String(hour).padStart(2, "0")}:00`);

  return (
    <section>
      <SectionHeader
        title={peak ? tr(`On vous écoute surtout à ${formatHour(peak.hour)}`, `People listen most around ${formatHour(peak.hour)}`) : tr("Heures d'écoute", "Listening hours")}
        description={peak
          ? tr("Publiez votre prochain mix un peu avant cette heure.", "Release your next mix a little before then.")
          : tr("Pas encore d'écoutes sur cette période.", "No plays for this period yet.")}
      />
      {hours.length > 0 && (
        <ol className="flex h-64 items-stretch gap-0.5 sm:gap-2">
          {hours.map((h) => (
            <li key={h.hour} title={`${formatHour(h.hour)} : ${h.plays}`} className="flex min-w-0 flex-1 flex-col">
              <span className="sr-only">{formatHour(h.hour)} : {formatCount(h.plays)} {tr("écoutes", "plays")}</span>
              <span aria-hidden className="flex flex-1 items-end overflow-hidden rounded-t-full">
                <span
                  className={cn("h-full w-full origin-bottom rounded-t-full transition-transform duration-500", h.hour === peak?.hour ? "bg-gold" : "bg-brand-strong")}
                  style={{ transform: `scaleY(${max > 0 ? Math.max(h.plays / max, 0.02) : 0.02})` }}
                />
              </span>
              <span aria-hidden className="mt-2 h-4 whitespace-nowrap text-xs text-muted tabular-nums">{h.hour % HOUR_LABEL_STEP === 0 ? h.hour : ""}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
