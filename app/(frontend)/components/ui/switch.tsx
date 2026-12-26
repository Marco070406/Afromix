"use client";

import { useId } from "react";
import { cn } from "@/app/(frontend)/lib/utils";

interface SwitchProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** Interrupteur avec son libellé ; toute la ligne est cliquable. */
export function Switch({ label, description, checked, onChange, disabled, className }: SwitchProps) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-describedby={description ? `${id}-desc` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left disabled:opacity-50", className)}
    >
      <span className="min-w-0">
        <span id={`${id}-label`} className="block text-sm font-medium text-white">{label}</span>
        {description && <span id={`${id}-desc`} className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn("relative h-7 w-12 flex-shrink-0 rounded-full transition-colors duration-200", checked ? "bg-brand-strong" : "bg-white/20")}
      >
        <span className={cn("absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform duration-200", checked && "translate-x-5")} />
      </span>
    </button>
  );
}
