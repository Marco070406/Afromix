"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { Button } from "@/app/(frontend)/components/ui/button";
import type { ReportTargetType } from "@/app/(frontend)/lib/report-reasons";
import { ReportDialog } from "./report-dialog";

interface ReportButtonProps {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  /** Auteur du contenu : on ne se signale pas soi-même */
  ownerId: string;
  /** « compact » : petite icône pour les commentaires */
  compact?: boolean;
}

export function ReportButton({ ownerId, compact = false, ...target }: ReportButtonProps) {
  const { tr } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (user?.id === ownerId) return null;

  const label = tr("Signaler", "Report");
  return (
    <>
      {compact ? (
        <button type="button" onClick={() => setOpen(true)} aria-label={label} title={label} className="p-1 text-zinc-500 hover:text-red-400 transition-colors">
          <Flag className="h-3.5 w-3.5" />
        </button>
      ) : (
        <Button type="button" variant="secondary" size="icon" onClick={() => setOpen(true)} aria-label={label} title={label}>
          <Flag className="h-4 w-4" />
        </Button>
      )}
      {open && <ReportDialog {...target} onClose={() => setOpen(false)} />}
    </>
  );
}
