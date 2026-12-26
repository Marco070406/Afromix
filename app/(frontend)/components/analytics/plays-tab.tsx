"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Period } from "@/app/(frontend)/components/analytics/period-picker";
import { TrendChart } from "@/app/(frontend)/components/analytics/trend-chart";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { analyticsApi } from "@/app/(frontend)/lib/api/analytics";
import { formatCount } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type Granularity = "day" | "week" | "month";

/** « 3 juin » à partir de la date renvoyée par l'API. */
export function formatChartDate(value: string | number, language: "fr" | "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "short" });
}

export function PlaysTab({ period }: { period: Period }) {
  const { language, tr } = useI18n();
  const [granularity, setGranularity] = useState<Granularity>("day");
  const { data, isLoading } = useQuery({
    queryKey: ["analytics-plays", period, granularity],
    queryFn: () => analyticsApi.plays(period, granularity),
  });
  const points = data?.data?.series ?? [];
  const total = points.reduce((sum, p) => sum + p.total, 0);
  const average = points.length > 0 ? Math.round(total / points.length) : 0;
  const units: Record<Granularity, { label: string; per: string }> = {
    day: { label: tr("Par jour", "Daily"), per: tr("par jour", "per day") },
    week: { label: tr("Par semaine", "Weekly"), per: tr("par semaine", "per week") },
    month: { label: tr("Par mois", "Monthly"), per: tr("par mois", "per month") },
  };
  const summary = tr(
    `${formatCount(total)} écoutes, soit ${formatCount(average)} en moyenne ${units[granularity].per}`,
    `${formatCount(total)} plays, ${formatCount(average)} on average ${units[granularity].per}`
  );

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader title={tr("Écoutes sur la période", "Plays over the period")} description={points.length > 0 ? summary : undefined} className="mb-0" />
        <ChipRow label={tr("Regrouper", "Group by")}>
          {(Object.keys(units) as Granularity[]).map((g) => <Chip key={g} selected={granularity === g} onClick={() => setGranularity(g)}>{units[g].label}</Chip>)}
        </ChipRow>
      </div>
      {isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : points.length > 0 ? (
        <TrendChart
          data={points}
          xKey="date"
          series={[
            { key: "mixes", label: "Mixes", color: "#A855F7" },
            { key: "tracks", label: tr("Morceaux", "Tracks"), color: "#F5B83D" },
          ]}
          formatX={(v) => formatChartDate(v, language)}
          summary={summary}
        />
      ) : (
        <p className="border-t border-line pt-4 text-sm text-muted">{tr("Pas encore d'écoutes sur cette période.", "No plays for this period yet.")}</p>
      )}
    </section>
  );
}
