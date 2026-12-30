"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { PeriodPicker, type Period } from "@/app/(frontend)/components/analytics/period-picker";
import { formatChartDate } from "@/app/(frontend)/components/analytics/plays-tab";
import { TrendChart } from "@/app/(frontend)/components/analytics/trend-chart";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { buttonVariants } from "@/app/(frontend)/components/ui/button";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader, SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Stat } from "@/app/(frontend)/components/ui/stat";
import { analyticsApi } from "@/app/(frontend)/lib/api/analytics";
import { formatCount, playsLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const TOP_COUNT = 5;

function DashboardContent() {
  const { language, t, tr } = useI18n();
  const [period, setPeriod] = useState<Period>("30d");

  const { data: overviewData, isLoading: overviewLoading, error, refetch } = useQuery({
    queryKey: ["analytics-overview", period],
    queryFn: () => analyticsApi.overview(period),
  });
  const { data: playsData, isLoading: playsLoading } = useQuery({
    queryKey: ["analytics-plays", period],
    queryFn: () => analyticsApi.plays(period),
  });
  const { data: topData } = useQuery({
    queryKey: ["analytics-top", "playCount"],
    queryFn: () => analyticsApi.topContent("playCount", TOP_COUNT),
  });

  const overview = overviewData?.data;
  const points = playsData?.data?.series ?? [];
  const topMixes = topData?.data?.mixes ?? [];
  const total = points.reduce((sum, p) => sum + p.total, 0);

  if (error) return <div className="page"><ErrorState message={t("dashboard.loadError")} onRetry={() => refetch()} /></div>;

  return (
    <div className="page">
      <PageHeader
        title={t("dashboard.title")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/mixes" className={buttonVariants({ variant: "secondary" })}>{t("nav.myMixes")}</Link>
            <Link href="/upload" className={buttonVariants()}>
              <Upload className="h-4 w-4" />
              {tr("Publier un mix", "Publish a mix")}
            </Link>
          </div>
        }
      />
      <PeriodPicker value={period} onChange={setPeriod} />

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
        <Stat label={t("dashboard.totalPlays")} value={formatCount(overview?.totalPlays ?? 0)} growth={overview?.playsGrowth} loading={overviewLoading} />
        <Stat label={t("dashboard.likes")} value={formatCount(overview?.totalLikes ?? 0)} loading={overviewLoading} />
        <Stat label={t("dashboard.followers")} value={formatCount(overview?.totalFollowers ?? 0)} growth={overview?.followersGrowth} loading={overviewLoading} />
        <Stat label={t("dashboard.published")} value={formatCount(overview?.totalMixes ?? 0)} loading={overviewLoading} />
      </dl>

      <section className="mt-14">
        <SectionHeader title={t("dashboard.playsEvolution")} href="/analytics" linkText={tr("Toutes les statistiques", "All stats")} />
        {playsLoading ? (
          <Skeleton className="h-64 w-full sm:h-80" />
        ) : points.length > 0 ? (
          <TrendChart
            data={points}
            xKey="date"
            series={[{ key: "total", label: tr("Écoutes", "Plays"), color: "#A855F7" }]}
            formatX={(v) => formatChartDate(v, language)}
            summary={tr(`${formatCount(total)} écoutes sur la période`, `${formatCount(total)} plays over the period`)}
          />
        ) : (
          <p className="border-t border-line pt-4 text-sm text-muted">{t("dashboard.noDataPeriod")}</p>
        )}
      </section>

      {topMixes.length > 0 && (
        <section className="mt-14">
          <SectionHeader title={t("dashboard.topMixes")} />
          <ol className="border-b border-line">
            {topMixes.map((mix, i) => (
              <li key={mix.id} className="flex items-center gap-4 border-t border-line py-3">
                <span className="type-poster w-8 flex-shrink-0 text-center text-3xl text-muted tabular-nums">{i + 1}</span>
                <Link href={`/mixes/${mix.slug}`} className="min-w-0 flex-1 truncate font-semibold text-white underline-offset-4 hover:underline">{mix.title}</Link>
                <span className="flex-shrink-0 text-right text-sm text-zinc-200 tabular-nums">{playsLabel(mix.playCount, language)}</span>
                <span className="hidden w-24 flex-shrink-0 text-right text-sm text-muted tabular-nums sm:block">{formatCount(mix.likeCount)} {tr("j'aime", "likes")}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return <RequireAuth role="ARTIST"><DashboardContent /></RequireAuth>;
}
