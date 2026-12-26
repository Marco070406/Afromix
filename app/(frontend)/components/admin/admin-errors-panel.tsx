"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, type AdminError } from "@/app/(frontend)/lib/api/admin";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { timeAgo } from "@/app/(frontend)/lib/utils";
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
    <li className="border-t border-line py-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <p className="break-words font-semibold text-white">{error.message}</p>
          <p className="mt-1 break-words text-sm text-muted">
            {error.source === "SERVER" ? tr("Serveur", "Server") : tr("Navigateur", "Browser")}
            {error.path && `, ${error.path}`}, {tr(`${error.count} fois`, `${error.count} time${error.count === 1 ? "" : "s"}`)},{" "}
            {tr("dernière :", "last:")} {timeAgo(error.lastSeenAt, language)}
          </p>
        </div>
        {!error.resolvedAt && (
          <Button size="sm" variant="secondary" className="flex-shrink-0 self-start" isLoading={resolve.isPending} onClick={() => resolve.mutate()}>
            {tr("Classer", "Resolve")}
          </Button>
        )}
      </div>
      {error.stack && (
        <details className="mt-2">
          <summary className="inline-block cursor-pointer py-1.5 text-sm text-muted underline underline-offset-4 hover:text-white">{tr("Détails techniques", "Technical details")}</summary>
          <pre tabIndex={0} className="mt-2 overflow-x-auto rounded-xl bg-black/40 p-4 text-xs text-zinc-300">{error.stack}</pre>
        </details>
      )}
    </li>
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
      <ChipRow label={tr("Filtrer les erreurs", "Filter errors")} className="mb-6">
        <Chip selected={!resolved} onClick={() => setResolved(false)}>{tr("À traiter", "Open")}</Chip>
        <Chip selected={resolved} onClick={() => setResolved(true)}>{tr("Classées", "Resolved")}</Chip>
      </ChipRow>
      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : errors.length > 0 ? (
        <ul className="border-b border-line">{errors.map((error) => <ErrorRow key={error.id} error={error} />)}</ul>
      ) : (
        <EmptyState title={resolved ? tr("Aucune erreur classée", "No resolved errors") : tr("Aucune erreur à traiter", "No open errors")} />
      )}
    </div>
  );
}
