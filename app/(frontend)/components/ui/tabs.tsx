"use client";

import { useRef } from "react";
import { cn } from "@/app/(frontend)/lib/utils";

export interface TabItem<T extends string> {
  id: T;
  label: React.ReactNode;
  count?: number;
}

interface TabsProps<T extends string> {
  label: string;
  tabs: ReadonlyArray<TabItem<T>>;
  active: T;
  onChange: (id: T) => void;
  className?: string;
}

/** Onglets soulignés, utilisables avec les flèches du clavier. */
export function Tabs<T extends string>({ label, tabs, active, onChange, className }: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    // Les flèches ne doivent pas aussi avancer le lecteur
    e.stopPropagation();
    const index = tabs.findIndex((t) => t.id === active);
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    listRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("no-scrollbar flex gap-6 overflow-x-auto border-b border-line", className)}
    >
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative flex h-12 flex-shrink-0 items-center gap-2 whitespace-nowrap text-base font-semibold focus-visible:-outline-offset-2",
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-brand-gradient after:transition-transform after:duration-300",
              selected ? "text-white after:scale-x-100" : "text-muted after:scale-x-0 hover:text-white"
            )}
          >
            {tab.label}
            {tab.count !== undefined && <span className="text-sm font-medium text-subtle tabular-nums">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
