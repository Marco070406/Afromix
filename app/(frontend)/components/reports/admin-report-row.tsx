"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { adminApi, type AdminReport } from "@/app/(frontend)/lib/api/admin";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { REPORT_REASONS } from "@/app/(frontend)/lib/report-reasons";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { Button } from "@/app/(frontend)/components/ui/button";
import { timeAgo } from "@/app/(frontend)/lib/utils";

const TYPE_LABELS: Record<string, { fr: string; en: string }> = {
  MIX: { fr: "Mix", en: "Mix" },
  TRACK: { fr: "Morceau", en: "Track" },
  ALBUM: { fr: "Album", en: "Album" },
  USER: { fr: "Compte", en: "Account" },
  COMMENT: { fr: "Commentaire", en: "Comment" },
};

/** Applique réellement la sanction au contenu signalé. */
async function sanction(report: AdminReport): Promise<void> {
  const { targetType, targetId, reason } = report;
  if (targetType === "MIX") await adminApi.setContentStatus("mix", targetId, "REMOVED", reason);
  else if (targetType === "TRACK") await adminApi.setContentStatus("track", targetId, "REMOVED", reason);
  else if (targetType === "ALBUM") await adminApi.setContentStatus("album", targetId, "REMOVED", reason);
  else if (targetType === "USER") await adminApi.suspendUser(targetId, reason);
  else if (targetType === "COMMENT") await socialApi.deleteComment(targetId);
}

export function AdminReportRow({ report }: { report: AdminReport }) {
  const { tr, language } = useI18n();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const { target } = report;
  const isUser = report.targetType === "USER";
  const type = TYPE_LABELS[report.targetType];
  const reason = REPORT_REASONS.find((r) => r.value === report.reason);
  const canSanction = !!target && !target.removed;
  const sanctionLabel = isUser ? tr("Suspendre", "Suspend") : tr("Retirer", "Remove");

  const mutation = useMutation({
    mutationFn: async (action: "sanction" | "dismiss" | "close") => {
      if (action === "dismiss") return adminApi.processReport(report.id, "DISMISSED");
      if (action === "close") return adminApi.processReport(report.id, "REVIEWED");
      await sanction(report);
      const note = isUser ? tr("Compte suspendu", "Account suspended") : tr("Contenu retiré", "Content removed");
      return adminApi.processReport(report.id, "ACTION_TAKEN", note);
    },
    onSuccess: () => toast.success(tr("Signalement traité", "Report handled")),
    onError: () => toast.error(tr("Impossible de traiter le signalement", "Could not handle the report")),
    // Même après un échec partiel, la liste doit refléter l'état réel du contenu
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin-reports"] }),
  });

  const question = isUser
    ? tr(`Suspendre le compte « ${target?.label} » ?`, `Suspend the account "${target?.label}"?`)
    : tr(`Retirer « ${target?.label} » du site ?`, `Remove "${target?.label}" from the site?`);

  return (
    <li className="border-t border-line py-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="break-words text-lg font-bold text-white">
            {!target ? (
              <span className="text-muted">{tr("Contenu supprimé depuis", "Content since deleted")}</span>
            ) : target.href ? (
              <Link href={target.href} target="_blank" className="underline decoration-line-strong underline-offset-4 hover:decoration-brand">
                {target.label}
                <span className="sr-only"> {tr("(nouvel onglet)", "(new tab)")}</span>
                <ExternalLink aria-hidden className="ml-1.5 inline h-4 w-4 text-muted" />
              </Link>
            ) : (
              target.label
            )}
            {target?.removed && (
              <span className="ml-2 text-sm font-normal text-muted">
                {isUser ? tr("(déjà suspendu)", "(already suspended)") : tr("(déjà retiré)", "(already removed)")}
              </span>
            )}
          </p>
          <p className="mt-1 text-sm text-zinc-200">
            {type ? tr(type.fr, type.en) : report.targetType} : {reason ? tr(reason.fr, reason.en) : report.reason}
          </p>
          {report.details && <p className="mt-2 max-w-[70ch] break-words text-sm text-muted">{report.details}</p>}
          <p className="mt-2 text-sm text-muted">
            {tr("Signalé par", "Reported by")} {report.reporter.profile?.displayName ?? report.reporter.email}, {timeAgo(report.createdAt, language)}
          </p>
          {report.moderatorNote && <p className="mt-1 text-sm text-muted">{tr("Décision :", "Decision:")} {report.moderatorNote}</p>}
        </div>
        {report.status === "PENDING" && !confirming && (
          <div className="flex flex-shrink-0 gap-2">
            {canSanction ? (
              <Button size="sm" variant="danger" disabled={mutation.isPending} onClick={() => setConfirming(true)}>{sanctionLabel}</Button>
            ) : (
              <Button size="sm" variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate("close")}>{tr("Classer", "Close")}</Button>
            )}
            <Button size="sm" variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate("dismiss")}>{tr("Ignorer", "Dismiss")}</Button>
          </div>
        )}
      </div>
      {confirming && (
        <div role="group" aria-label={question} className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-surface p-4 animate-fade-in">
          <p className="min-w-0 flex-1 basis-60 break-words text-sm font-semibold text-white">{question}</p>
          <Button size="sm" variant="ghost" autoFocus disabled={mutation.isPending} onClick={() => setConfirming(false)}>{tr("Annuler", "Cancel")}</Button>
          <Button size="sm" variant="danger" isLoading={mutation.isPending} onClick={() => mutation.mutate("sanction", { onSettled: () => setConfirming(false) })}>{sanctionLabel}</Button>
        </div>
      )}
    </li>
  );
}
