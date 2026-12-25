"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bug, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { adminApi, type AdminError } from "@/app/(frontend)/lib/api/admin";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { cn, timeAgo } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

function ErrorRow({ error }: { error: AdminError }) {
  const { tr, language } = useI18n();
  const queryClient = useQueryClient();
  const resolve = useMutation({
    mutationFn: () => adminApi.resolveError(error.id),
    onSuccess: () => toast.success(tr("Erreur classée", "Error resolved")),
    onError: () => toast.error(tr("Impossible de classer l'erreur", "Could not resolve the error")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin-errors"] }),
  });

  return (
    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white break-words">{error.message}</p>
          <p className="text-xs text-zinc-400 mt-1 break-words">
            {error.source === "SERVER" ? tr("Serveur", "Server") : tr("Navigateur", "Browser")}
            {error.path ? ` • ${error.path}` : ""} • {error.count} {tr("fois", "times")} • {tr("dernière :", "last:")}{" "}
            {timeAgo(error.lastSeenAt, language)}
          </p>
        </div>
        {!error.resolvedAt && (
          <Button size="sm" variant="secondary" className="flex-shrink-0 self-start" isLoading={resolve.isPending} onClick={() => resolve.mutate()}>
            <CheckCircle className="h-3.5 w-3.5" /> {tr("Classer", "Resolve")}
          </Button>
        )}
      </div>
      {error.stack && (
        <details className="mt-2">
          <summary className="text-xs text-zinc-400 cursor-pointer">{tr("Détails techniques", "Technical details")}</summary>
          <pre className="mt-2 p-3 rounded-lg bg-black/40 text-[11px] text-zinc-400 overflow-x-auto">{error.stack}</pre>
        </details>
      )}
    </div>
  );
}

/** Onglet « Erreurs » de l'administration : erreurs du site, regroupées par type. */
export function AdminErrorsPanel() {
  const { tr } = useI18n();
  const [resolved, setResolved] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-errors", resolved],
    queryFn: () => adminApi.listErrors(resolved),
  });
  const errors = data?.data ?? [];

  return (
    <div>
      <div className="flex gap-1 mb-4">
        {[false, true].map((value) => (
          <button key={String(value)} onClick={() => setResolved(value)}
            className={cn("px-3 py-1.5 text-xs rounded-lg transition-all", resolved === value ? "bg-white/[0.10] text-white" : "text-zinc-500 hover:text-white")}>
            {value ? tr("Classées", "Resolved") : tr("À traiter", "Open")}
          </button>
        ))}
      </div>
      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : errors.length > 0 ? (
        <div className="space-y-2">{errors.map((error) => <ErrorRow key={error.id} error={error} />)}</div>
      ) : (
        <EmptyState icon={Bug} title={resolved ? tr("Aucune erreur classée", "No resolved errors") : tr("Aucune erreur à traiter", "No open errors")} />
      )}
    </div>
  );
}
