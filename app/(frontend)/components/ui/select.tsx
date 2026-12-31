"use client";

import * as React from "react";
import * as RadixSelect from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/app/(frontend)/lib/utils";

export interface SelectOption {
  /** Chaîne vide : aucun choix (« Tous les pays »…) */
  value: string;
  label: string;
}

export interface SelectProps {
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
  error?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
  onBlur?: () => void;
  ref?: React.Ref<HTMLButtonElement>;
}

/** Radix réserve la chaîne vide à « rien de choisi » et refuse une option qui la porte. */
const EMPTY = "__vide__";
const SCROLL_BUTTON = "flex h-7 items-center justify-center text-muted";

/** Liste déroulante au style d'AfroMix : clavier, saisie des premières lettres et lecteurs d'écran compris. */
export function Select({ options, value, onValueChange, label, error, id, className, onBlur, ref, ...aria }: SelectProps) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  // Valeur absente de la liste : la première option s'affiche, comme dans une liste native
  const selected = options.find((option) => option.value === value) ?? options[0];

  // Radix peut signaler "" quand les options changent : ce n'est pas un choix de l'utilisateur
  const choose = (next: string) => next && onValueChange(next === EMPTY ? "" : next);

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && <label htmlFor={fieldId} className="text-sm font-medium text-zinc-200">{label}</label>}
      <RadixSelect.Root value={selected ? selected.value || EMPTY : ""} onValueChange={choose}>
        <RadixSelect.Trigger
          ref={ref}
          id={fieldId}
          onBlur={onBlur}
          aria-label={aria["aria-label"]}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "group flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface-2 px-4 text-left text-sm text-white",
            "hover:border-white/25 data-[state=open]:border-brand",
            error && "border-red-500/70",
            className
          )}
        >
          <span className={cn("truncate", !selected?.value && "text-muted")}>
            <RadixSelect.Value>{selected?.label}</RadixSelect.Value>
          </span>
          <ChevronDown aria-hidden className="h-4 w-4 flex-shrink-0 text-muted transition-transform group-data-[state=open]:rotate-180" />
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            // Au-dessus des fenêtres modales (z-100)
            className="z-[105] max-h-[min(20rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line-strong bg-surface-2 text-white shadow-2xl shadow-black/60 animate-fade-in"
          >
            <RadixSelect.ScrollUpButton className={SCROLL_BUTTON}><ChevronUp className="h-4 w-4" /></RadixSelect.ScrollUpButton>
            <RadixSelect.Viewport className="p-1.5">
              {options.map((option) => (
                <RadixSelect.Item
                  key={option.value}
                  value={option.value || EMPTY}
                  className={cn(
                    "flex min-h-11 cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none! lg:min-h-9",
                    "data-[highlighted]:bg-white/[0.12] data-[highlighted]:text-white data-[state=checked]:font-semibold data-[state=checked]:text-white"
                  )}
                >
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                  <RadixSelect.ItemIndicator><Check aria-hidden className="h-4 w-4 text-brand" /></RadixSelect.ItemIndicator>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
            <RadixSelect.ScrollDownButton className={SCROLL_BUTTON}><ChevronDown className="h-4 w-4" /></RadixSelect.ScrollDownButton>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
      {error && <p id={errorId} role="alert" className="mt-0.5 text-xs text-red-400">{error}</p>}
    </div>
  );
}
