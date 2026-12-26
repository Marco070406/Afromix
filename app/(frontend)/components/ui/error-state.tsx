"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "./button";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  const { tr } = useI18n();
  return (
    <div role="alert" className="flex flex-col items-start gap-4 rounded-2xl border border-red-500/30 bg-red-500/[0.06] px-6 py-8 sm:px-10">
      <AlertCircle aria-hidden className="h-7 w-7 text-red-400" />
      <div>
        <p className="font-display text-xl font-bold text-white [font-stretch:84%]">
          {title ?? tr("Le chargement a échoué", "Loading failed")}
        </p>
        <p className="mt-1 max-w-[52ch] text-sm text-muted">
          {message ?? tr("Vérifiez votre connexion, puis réessayez.", "Check your connection, then try again.")}
        </p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {tr("Réessayer", "Try again")}
        </Button>
      )}
    </div>
  );
}
