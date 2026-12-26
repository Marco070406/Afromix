"use client";

import { Check } from "lucide-react";
import { Button } from "@/app/(frontend)/components/ui/button";
import { cn } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface StepListProps {
  steps: readonly string[];
  current: number;
}

/** Les cinq étapes de l'envoi : en colonne sur ordinateur, réduites à une barre sur téléphone. */
export function StepList({ steps, current }: StepListProps) {
  const { tr } = useI18n();
  return (
    <nav aria-label={tr("Étapes", "Steps")}>
      <div className="lg:hidden">
        <p className="text-sm text-muted">{tr(`Étape ${current + 1} sur ${steps.length}`, `Step ${current + 1} of ${steps.length}`)}</p>
        <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-white/15">
          <div className="h-full origin-left bg-brand-gradient transition-transform duration-500" style={{ transform: `scaleX(${(current + 1) / steps.length})` }} />
        </div>
      </div>
      <ol className="hidden space-y-1 lg:block">
        {steps.map((step, i) => (
          <li key={step} aria-current={i === current ? "step" : undefined} className={cn("flex items-center gap-4 py-2", i === current ? "text-white" : "text-muted")}>
            <span aria-hidden className={cn("type-poster flex w-9 justify-center text-4xl tabular-nums", i > current && "opacity-50")}>
              {i < current ? <Check className="h-6 w-6 text-emerald-400" /> : i + 1}
            </span>
            <span className={cn("text-sm", i === current && "font-semibold")}>{step}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface StepFooterProps {
  onBack?: () => void;
  children: React.ReactNode;
}

export function StepFooter({ onBack, children }: StepFooterProps) {
  const { tr } = useI18n();
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
      {onBack ? <Button variant="ghost" onClick={onBack}>{tr("Retour", "Back")}</Button> : <span />}
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function StepTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{title}</h2>
      {description && <p className="mt-1.5 max-w-[60ch] text-pretty text-sm text-muted">{description}</p>}
    </div>
  );
}
