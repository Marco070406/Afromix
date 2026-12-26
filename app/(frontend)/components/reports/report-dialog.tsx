"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { REPORT_REASONS, type ReportReasonValue, type ReportTargetType } from "@/app/(frontend)/lib/report-reasons";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { Button } from "@/app/(frontend)/components/ui/button";

const MAX_DETAILS = 1000;
const HTTP_TOO_MANY_REQUESTS = 429;

export interface ReportDialogProps {
  targetType: ReportTargetType;
  targetId: string;
  /** Ce qui est signalé, affiché sous le titre */
  targetLabel: string;
  onClose: () => void;
}

/** Signalement d'un mix, d'un compte ou d'un commentaire à l'équipe de modération. */
export function ReportDialog({ targetType, targetId, targetLabel, onClose }: ReportDialogProps) {
  const { tr } = useI18n();
  const { user } = useAuth();
  const ids = useId();
  const [reason, setReason] = useState<ReportReasonValue | null>(null);
  const [details, setDetails] = useState("");

  const mutation = useMutation({
    mutationFn: (value: ReportReasonValue) =>
      socialApi.report(targetType, targetId, value, details.trim() || undefined),
    onSuccess: () => {
      toast.success(tr("Merci, votre signalement a été envoyé.", "Thank you, your report has been sent."));
      onClose();
    },
    onError: (err) =>
      toast.error(
        err instanceof ApiError && err.status === HTTP_TOO_MANY_REQUESTS
          ? tr("Trop de signalements envoyés. Réessayez plus tard.", "Too many reports sent. Try again later.")
          : tr("Envoi impossible. Réessayez.", "Could not send the report. Try again.")
      ),
  });

  return (
    <Modal title={tr("Signaler", "Report")} description={targetLabel} onClose={onClose} size="sm">
      <div className="space-y-5">
        {!user ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-300">
              {tr("Connectez-vous pour envoyer un signalement.", "Log in to send a report.")}
            </p>
            <Link href="/login" className="inline-flex items-center rounded-full bg-brand-gradient px-5 h-11 text-sm font-semibold text-white">
              {tr("Se connecter", "Log in")}
            </Link>
          </div>
        ) : (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (reason) mutation.mutate(reason);
            }}
          >
            <fieldset className="space-y-1">
              <legend className="text-sm font-semibold text-white mb-2">{tr("Pour quelle raison ?", "What is the reason?")}</legend>
              {REPORT_REASONS.map((r) => (
                <label key={r.value} className="flex items-center gap-3 min-h-11 text-sm text-zinc-200 hover:text-white cursor-pointer">
                  <input
                    type="radio"
                    name={`${ids}-reason`}
                    value={r.value}
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                    className="h-5 w-5 accent-purple-500"
                  />
                  {tr(r.fr, r.en)}
                </label>
              ))}
            </fieldset>
            <div className="space-y-2">
              <label htmlFor={`${ids}-details`} className="text-sm font-semibold text-white">
                {tr("Précisions (facultatif)", "Details (optional)")}
              </label>
              <textarea
                id={`${ids}-details`}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={MAX_DETAILS}
                rows={3}
                className="w-full rounded-xl bg-surface-2 border border-line-strong p-3 text-sm text-white resize-none"
              />
            </div>
            <Button type="submit" disabled={!reason} isLoading={mutation.isPending}>
              {tr("Envoyer le signalement", "Send report")}
            </Button>
          </form>
        )}
      </div>
    </Modal>
  );
}
