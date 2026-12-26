import type { LucideIcon } from "lucide-react";
import { Button } from "./button";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-line-strong px-6 py-10 sm:px-10">
      {Icon && <Icon aria-hidden className="h-7 w-7 text-subtle" />}
      <div>
        <p className="font-display text-xl font-bold text-white [font-stretch:84%]">{title}</p>
        {description && <p className="mt-1 max-w-[52ch] text-sm text-muted">{description}</p>}
      </div>
      {action && (
        <Button variant="secondary" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
