"use client";

import { formatCount } from "@/app/(frontend)/lib/utils";

interface BarListItem {
  id: string;
  label: string;
  detail?: string;
  plays: number;
  pct: number;
}

/** Classement en barres : la première donne l'échelle. */
export function BarList({ items }: { items: readonly BarListItem[] }) {
  const max = Math.max(...items.map((i) => i.pct), 1);
  return (
    <ol className="border-b border-line">
      {items.map((item) => (
        <li key={item.id} className="border-t border-line py-3">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 truncate font-semibold text-white">
              {item.label}{item.detail && <span className="font-normal text-muted">, {item.detail}</span>}
            </span>
            <span className="flex-shrink-0 text-zinc-200 tabular-nums">{formatCount(item.plays)} <span className="inline-block w-12 text-right text-muted">{item.pct} %</span></span>
          </div>
          <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full origin-left rounded-full bg-brand-strong transition-transform duration-500" style={{ transform: `scaleX(${item.pct / max})` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
