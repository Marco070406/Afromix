"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { GeographyTab, HoursTab } from "@/app/(frontend)/components/analytics/audience-tabs";
import { PeriodPicker, type Period } from "@/app/(frontend)/components/analytics/period-picker";
import { PlaysTab } from "@/app/(frontend)/components/analytics/plays-tab";
import { TopContentTab } from "@/app/(frontend)/components/analytics/top-content-tab";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { Button } from "@/app/(frontend)/components/ui/button";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Stat } from "@/app/(frontend)/components/ui/stat";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { analyticsApi } from "@/app/(frontend)/lib/api/analytics";
import { formatCount } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type AnalyticsTab = "plays" | "geo" | "hours" | "top";

const MS_PER_MINUTE = 60_000;
const EXPORT_TOP_LIMIT = 15;

/** Télécharge les statistiques de la période dans un fichier JSON. */
function useAnalyticsExport(period: Period) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const [exporting, setExporting] = useState(false);

  const exportData = async () => {
    setExporting(true);
    try {
      const [overview, audience, plays, top] = await Promise.all([
        queryClient.fetchQuery({ queryKey: ["analytics-overview", period], queryFn: () => analyticsApi.overview(period) }),
        queryClient.fetchQuery({ queryKey: ["analytics-audience", period], queryFn: () => analyticsApi.audience(period) }),
        queryClient.fetchQuery({ queryKey: ["analytics-plays", period, "day"], queryFn: () => analyticsApi.plays(period, "day") }),
        queryClient.fetchQuery({ queryKey: ["analytics-top-content", "playCount"], queryFn: () => analyticsApi.topContent("playCount", EXPORT_TOP_LIMIT) }),
      ]);
      const { uniqueListeners, avgListenDurationMs, byCountry, byCity, peakHours } = audience.data;
      const payload = {
        period,
        generatedAt: new Date().toISOString(),
        overview: overview.data,
        audience: { uniqueListeners, avgListenDurationMinutes: Math.round(avgListenDurationMs / MS_PER_MINUTE), byCountry, byCity, peakHours },
        playsSeries: plays.data.series,
        topContent: [...top.data.mixes, ...top.data.tracks].sort((a, b) => b.playCount - a.playCount),
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `afromix-analytics-${period}-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(tr("Statistiques exportées", "Stats exported"));
    } catch {
      toast.error(tr("L'export a échoué, réessayez.", "The export failed, please try again."));
    } finally {
      setExporting(false);
    }
  };

  return { exporting, exportData };
}

function AnalyticsContent() {
  const { tr } = useI18n();
  const [period, setPeriod] = useState<Period>("30d");
  const [tab, setTab] = useState<AnalyticsTab>("plays");
  const { exporting, exportData } = useAnalyticsExport(period);

  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ["analytics-overview", period],
    queryFn: () => analyticsApi.overview(period),
  });
  const { data: audienceData, isLoading: audienceLoading, error, refetch } = useQuery({
    queryKey: ["analytics-audience", period],
    queryFn: () => analyticsApi.audience(period),
  });
  const overview = overviewData?.data;
  const audience = audienceData?.data;

  if (error) {
    return (
      <div className="page">
        <ErrorState message={tr("Les statistiques sont momentanément indisponibles.", "Stats are unavailable right now.")} onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={tr("Statistiques", "Stats")}
        actions={
          <Button variant="secondary" isLoading={exporting} onClick={exportData}>
            {!exporting && <Download className="h-4 w-4" />}
            {tr("Exporter en JSON", "Export as JSON")}
          </Button>
        }
      />
      <PeriodPicker value={period} onChange={setPeriod} />

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
        <Stat label={tr("Écoutes cumulées", "Total plays")} value={formatCount(overview?.totalPlays ?? 0)} growth={overview?.playsGrowth} loading={overviewLoading} />
        <Stat label={tr("Auditeurs uniques", "Unique listeners")} value={formatCount(audience?.uniqueListeners ?? 0)} loading={audienceLoading} />
        <Stat label={tr("Durée moyenne d'écoute", "Average listening time")} value={`${Math.round((audience?.avgListenDurationMs ?? 0) / MS_PER_MINUTE)} min`} loading={audienceLoading} />
        <Stat label={tr("Pays d'écoute", "Countries reached")} value={audience?.byCountry?.length ?? 0} loading={audienceLoading} />
      </dl>

      <Tabs
        label={tr("Détail des statistiques", "Detailed stats")}
        tabs={[
          { id: "plays", label: tr("Écoutes", "Plays") },
          { id: "geo", label: tr("Pays et villes", "Countries and cities") },
          { id: "hours", label: tr("Heures", "Hours") },
          { id: "top", label: tr("Classement", "Ranking") },
        ]}
        active={tab}
        onChange={setTab}
        className="mb-8 mt-12"
      />
      {tab === "plays" && <PlaysTab period={period} />}
      {tab === "geo" && <GeographyTab audience={audience} loading={audienceLoading} />}
      {tab === "hours" && <HoursTab audience={audience} loading={audienceLoading} />}
      {tab === "top" && <TopContentTab />}
    </div>
  );
}

export default function AnalyticsPage() {
  return <RequireAuth role="ARTIST"><AnalyticsContent /></RequireAuth>;
}
