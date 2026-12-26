"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminReportRow } from "@/app/(frontend)/components/reports/admin-report-row";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { adminApi } from "@/app/(frontend)/lib/api/admin";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type ReportFilter = "PENDING" | "REVIEWED" | "DISMISSED" | "ACTION_TAKEN";

export function AdminReportsPanel() {
  const { tr } = useI18n();
  const [status, setStatus] = useState<ReportFilter>("PENDING");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-reports", status],
    queryFn: () => adminApi.listReports({ status, page: 1 }),
  });
  const reports = data?.data ?? [];
  const filters: Array<{ id: ReportFilter; label: string }> = [
    { id: "PENDING", label: tr("En attente", "Pending") },
    { id: "ACTION_TAKEN", label: tr("Sanctionnés", "Action taken") },
    { id: "REVIEWED", label: tr("Classés", "Closed") },
    { id: "DISMISSED", label: tr("Ignorés", "Dismissed") },
  ];

  return (
    <div>
      <ChipRow label={tr("Filtrer les signalements", "Filter reports")} className="mb-6">
        {filters.map((f) => <Chip key={f.id} selected={status === f.id} onClick={() => setStatus(f.id)}>{f.label}</Chip>)}
      </ChipRow>
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : reports.length > 0 ? (
        <ul className="border-b border-line">{reports.map((report) => <AdminReportRow key={report.id} report={report} />)}</ul>
      ) : (
        <EmptyState title={status === "PENDING" ? tr("Rien à traiter", "Nothing to handle") : tr("Aucun signalement ici", "No reports here")} />
      )}
    </div>
  );
}
