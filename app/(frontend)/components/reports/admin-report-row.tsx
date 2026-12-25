"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, ExternalLink, XCircle } from "lucide-react";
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

  const confirmSanction = () => {
    const question = isUser
      ? tr(`Suspendre le compte « ${target?.label} » ?`, `Suspend the account "${target?.label}"?`)
      : tr(`Retirer « ${target?.label} » du site ?`, `Remove "${target?.label}" from the site?`);
    if (confirm(question)) mutation.mutate("sanction");
  };

  return (
    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
              {type ? tr(type.fr, type.en) : report.targetType}
            </span>
            <span className="text-xs text-zinc-400">{reason ? tr(reason.fr, reason.en) : report.reason}</span>
            <span className="text-xs text-zinc-600">{timeAgo(report.createdAt, language)}</span>
          </div>
          <p className="text-sm font-semibold text-white break-words">
            {!target ? (
              <span className="text-zinc-500">{tr("Contenu supprimé depuis", "Content since deleted")}</span>
            ) : target.href ? (
              <Link href={target.href} target="_blank" className="inline-flex items-center gap-1.5 hover:text-purple-300">
                {target.label}
                <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" />
              </Link>
            ) : (
              target.label
            )}
            {target?.removed && (
              <span className="ml-2 text-xs font-normal text-zinc-500">
                {isUser ? tr("(déjà suspendu)", "(already suspended)") : tr("(déjà retiré)", "(already removed)")}
              </span>
            )}
          </p>
          <p className="text-sm text-zinc-300 break-words">
            {tr("Par", "By")} <span className="text-white">{report.reporter.profile?.displayName ?? report.reporter.email}</span>
            {report.details && <span className="text-zinc-500"> — {report.details}</span>}
          </p>
          {report.moderatorNote && <p className="text-xs text-zinc-500 mt-1">Note : {report.moderatorNote}</p>}
        </div>
        {report.status === "PENDING" && (
          <div className="flex gap-2 flex-shrink-0">
            {canSanction ? (
              <Button size="sm" variant="danger" disabled={mutation.isPending} onClick={confirmSanction}>
                <XCircle className="h-3.5 w-3.5" /> {sanctionLabel}
              </Button>
            ) : (
              <Button size="sm" variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate("close")}>
                {tr("Classer", "Close")}
              </Button>
            )}
            <Button size="sm" variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate("dismiss")}>
              <CheckCircle className="h-3.5 w-3.5" /> {tr("Ignorer", "Dismiss")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
