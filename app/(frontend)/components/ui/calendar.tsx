"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, dayToDate, monthWeeks, sameMonth, toDayKey, type DayKey } from "@/app/(frontend)/lib/calendar";
import { cn } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface CalendarProps {
  selected: DayKey;
  /** Jour qui reçoit le clavier ; son mois est affiché */
  cursor: DayKey;
  onCursorChange: (day: DayKey) => void;
  onSelect: (day: DayKey) => void;
  /** Premier jour qu'on peut choisir */
  min?: DayKey;
}

const DAY_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const MONTH_STEPS: Readonly<Record<string, number>> = { PageUp: -1, PageDown: 1 };
const NAV_BUTTON = "flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-white/[0.08] hover:text-white disabled:pointer-events-none disabled:opacity-30";

/** Un mois au style d'AfroMix. Clavier : flèches pour les jours, Page préc. / suiv. pour les mois. */
export function Calendar({ selected, cursor, onCursorChange, onSelect, min }: CalendarProps) {
  const { language, tr } = useI18n();
  const cursorRef = useRef<HTMLButtonElement>(null);
  const focusCursor = useRef(true);
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  const today = toDayKey(new Date());
  const weeks = monthWeeks(cursor);

  // À l'ouverture et au clavier seulement : un clic sur « Mois suivant » garde le focus sur ce bouton
  useEffect(() => {
    if (focusCursor.current) cursorRef.current?.focus({ preventScroll: true });
    focusCursor.current = false;
  }, [cursor]);

  const moveTo = (day: DayKey) => onCursorChange(min && day < min ? min : day);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const next = e.key in DAY_STEPS ? addDays(cursor, DAY_STEPS[e.key])
      : e.key in MONTH_STEPS ? addMonths(cursor, MONTH_STEPS[e.key])
      : null;
    if (!next) return;
    e.preventDefault();
    focusCursor.current = true;
    moveTo(next);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={NAV_BUTTON} aria-label={tr("Mois précédent", "Previous month")} disabled={!!min && sameMonth(cursor, min)} onClick={() => moveTo(addMonths(cursor, -1))}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p aria-live="polite" className="text-base font-bold text-white first-letter:uppercase">
          {dayToDate(cursor).toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </p>
        <button type="button" className={NAV_BUTTON} aria-label={tr("Mois suivant", "Next month")} onClick={() => moveTo(addMonths(cursor, 1))}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      {/* Hauteur de six semaines : les flèches ne bougent pas d'un mois à l'autre */}
      <div className="min-h-[19.5rem]">
        <table role="grid" className="w-full table-fixed border-collapse" onKeyDown={handleKeyDown}>
          <thead>
            <tr>
              {weeks[0].map((day) => (
                <th key={day} scope="col" abbr={dayToDate(day).toLocaleDateString(locale, { weekday: "long" })} className="pb-1 text-xs font-medium text-muted">
                  {dayToDate(day).toLocaleDateString(locale, { weekday: "short" }).replace(".", "")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]}>
                {week.map((day) => (
                  <td key={day} role="gridcell" aria-selected={day === selected} className="p-0.5 text-center">
                    {sameMonth(day, cursor) && (
                      <button
                        ref={day === cursor ? cursorRef : undefined}
                        type="button"
                        tabIndex={day === cursor ? 0 : -1}
                        disabled={!!min && day < min}
                        aria-current={day === today ? "date" : undefined}
                        aria-label={dayToDate(day).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                        onClick={() => onSelect(day)}
                        className={cn(
                          "h-11 w-11 max-w-full rounded-full text-sm tabular-nums text-zinc-200 hover:bg-white/[0.12] hover:text-white",
                          "disabled:pointer-events-none disabled:text-zinc-600",
                          day === today && "font-bold text-gold",
                          day === selected && "bg-brand-gradient font-bold text-white"
                        )}
                      >
                        {Number(day.slice(8))}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
