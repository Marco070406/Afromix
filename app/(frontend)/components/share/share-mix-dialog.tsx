"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Button } from "@/app/(frontend)/components/ui/button";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { mixShareUrl, parseTimeParam, timestamp } from "@/app/(frontend)/lib/time-param";
import { cn } from "@/app/(frontend)/lib/utils";

interface ShareMixDialogProps {
  mix: { slug: string; title: string; durationSec: number | null };
  /** Position proposée par défaut (lecture en cours), ou null */
  defaultSec: number | null;
  onClose: () => void;
}

/** Partage d'un mix, avec un instant de départ facultatif (lien « ?t= »). */
export function ShareMixDialog({ mix, defaultSec, onClose }: ShareMixDialogProps) {
  const { tr } = useI18n();
  const proposed = defaultSec && defaultSec >= 1 ? Math.floor(defaultSec) : 0;
  const [withTime, setWithTime] = useState(proposed > 0);
  const [timeText, setTimeText] = useState(timestamp(proposed));
  const [copied, setCopied] = useState(false);

  const seconds = parseTimeParam(timeText);
  const tooLate = seconds !== null && !!mix.durationSec && seconds >= mix.durationSec;
  const invalid = withTime && (seconds === null || tooLate);
  const url = mixShareUrl(window.location.origin, mix.slug, withTime && !invalid ? seconds : null);
  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(tr("Lien copié !", "Link copied!"));
    } catch {
      toast.error(tr("Copie impossible : sélectionnez le lien à la main", "Could not copy: select the link manually"));
    }
  };

  const nativeShare = () => {
    navigator.share({ title: mix.title, url }).catch(() => {});
  };

  return (
    <Modal title={tr("Partager le mix", "Share the mix")} description={mix.title} onClose={onClose} size="sm">
      <div className="space-y-5">
        <div className="space-y-2">
          <label className="flex items-center gap-3 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={withTime}
              onChange={(e) => { setWithTime(e.target.checked); setCopied(false); }}
              className="h-5 w-5 accent-purple-500"
            />
            {tr("Commencer à", "Start at")}
            <input
              type="text"
              inputMode="numeric"
              value={timeText}
              onChange={(e) => { setTimeText(e.target.value); setWithTime(true); setCopied(false); }}
              aria-label={tr("Instant de départ (minutes:secondes)", "Start time (minutes:seconds)")}
              aria-invalid={invalid}
              className={cn(
                "w-28 h-11 rounded-lg bg-surface-2 border px-2 text-sm text-white tabular-nums ",
                invalid ? "border-red-500/60" : "border-line"
              )}
            />
          </label>
          {invalid && (
            <p className="text-xs text-red-400">
              {tooLate
                ? tr(`Le mix dure ${timestamp(mix.durationSec!)}.`, `The mix lasts ${timestamp(mix.durationSec!)}.`)
                : tr("Format attendu : 12:30 ou 1:02:05", "Expected format: 12:30 or 1:02:05")}
            </p>
          )}
        </div>

        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={tr("Lien à partager", "Link to share")}
          className="w-full h-11 rounded-xl bg-surface-2 border border-line px-3 text-sm text-muted"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={copy}
            disabled={invalid}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? tr("Copié", "Copied") : tr("Copier le lien", "Copy link")}
          </Button>
          {canNativeShare && (
            <Button
              type="button"
              variant="secondary"
              onClick={nativeShare}
              disabled={invalid}
            >
              <Share2 className="h-4 w-4" />
              {tr("Partager…", "Share…")}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
