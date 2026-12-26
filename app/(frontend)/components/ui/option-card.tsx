import { Check } from "lucide-react";
import { cn } from "@/app/(frontend)/lib/utils";

interface OptionCardProps {
  name: string;
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onSelect: () => void;
  className?: string;
}

/** Choix unique présenté en carte : un vrai bouton radio, donc utilisable avec les flèches. */
export function OptionCard({ name, value, title, description, checked, onSelect, className }: OptionCardProps) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-4 transition-colors duration-200",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-purple-400",
        checked ? "border-brand bg-brand/10" : "border-line-strong hover:border-white/30 hover:bg-white/[0.03]",
        className
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} onKeyDown={(e) => e.stopPropagation()} className="sr-only" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{title}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn("mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border", checked ? "border-brand-strong bg-brand-strong text-white" : "border-line-strong")}
      >
        {checked && <Check className="h-3 w-3" />}
      </span>
    </label>
  );
}
