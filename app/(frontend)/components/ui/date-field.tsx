"use client";

import { useId, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Calendar } from "@/app/(frontend)/components/ui/calendar";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Select } from "@/app/(frontend)/components/ui/select";
import { dayToDate, toDayKey, type DayKey } from "@/app/(frontend)/lib/calendar";
import { cn } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface DateFieldProps {
  label: string;
  /** « 2027-01-31 », ou « 2027-01-31T22:00 » avec l'heure ; vide si rien n'est choisi */
  value: string;
  onChange: (value: string) => void;
  /** Demande aussi l'heure, en proposant celle-ci */
  defaultTime?: string;
  /** Premier jour qu'on peut choisir ; aujourd'hui par défaut */
  min?: DayKey;
  required?: boolean;
}

const MINUTE_STEP = 5;
const toOptions = (count: number, step: number) =>
  Array.from({ length: count }, (_, i) => String(i * step).padStart(2, "0")).map((value) => ({ value, label: value }));
const HOURS = toOptions(24, 1);
const MINUTES = toOptions(60 / MINUTE_STEP, MINUTE_STEP);

/** Champ de date (et d'heure) au style d'AfroMix ; mêmes valeurs qu'un champ HTML `date` ou `datetime-local`. */
export function DateField({ label, value, onChange, defaultTime, min, required }: DateFieldProps) {
  const { language, tr } = useI18n();
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [day, time] = value.split("T");

  const close = () => {
    triggerRef.current?.focus({ preventScroll: true });
    setIsOpen(false);
  };
  const choose = (next: string) => {
    onChange(next);
    close();
  };

  const dayText = day && dayToDate(day).toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const text = time ? `${dayText}, ${time}` : dayText;

  return (
    <div className="flex w-full flex-col gap-1.5">
      <span id={`${id}-label`} className="text-sm font-medium text-zinc-200">{label}</span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-labelledby={`${id}-label ${id}`}
        onClick={() => setIsOpen(true)}
        className="flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface-2 px-4 text-left text-sm text-white hover:border-white/25"
      >
        <span className={cn("truncate", !text && "text-muted")}>{text || tr("Choisir une date", "Choose a date")}</span>
        <CalendarDays aria-hidden className="h-4 w-4 flex-shrink-0 text-muted" />
      </button>
      {isOpen && (
        <Modal title={label} size="sm" onClose={close}>
          <DatePicker
            day={day}
            time={defaultTime && (time ?? defaultTime)}
            min={min ?? toDayKey(new Date())}
            onChoose={choose}
            onClear={value && !required ? () => choose("") : undefined}
          />
        </Modal>
      )}
    </div>
  );
}

interface DatePickerProps {
  day: DayKey;
  time?: string;
  min: DayKey;
  onChoose: (value: string) => void;
  onClear?: () => void;
}

/** Sans heure, choisir un jour suffit ; avec l'heure, on valide l'ensemble. */
function DatePicker({ day, time, min, onChoose, onClear }: DatePickerProps) {
  const { tr } = useI18n();
  const [selected, setSelected] = useState(day);
  const [cursor, setCursor] = useState(day > min ? day : min);
  const [[hour, minute], setTime] = useState((time ?? "00:00").split(":"));

  const select = (next: DayKey) => {
    if (!time) return onChoose(next);
    setSelected(next);
    setCursor(next);
  };

  return (
    <div className="space-y-5">
      <Calendar selected={selected} cursor={cursor} onCursorChange={setCursor} onSelect={select} min={min} />
      {time && (
        <div className="grid grid-cols-2 gap-3">
          <Select label={tr("Heure", "Hour")} value={hour} onValueChange={(next) => setTime([next, minute])} options={HOURS} />
          <Select label={tr("Minutes", "Minutes")} value={minute} onValueChange={(next) => setTime([hour, next])} options={MINUTES} />
        </div>
      )}
      {(time || onClear) && (
        <div className="flex justify-end gap-2">
          {onClear && <Button type="button" variant="ghost" onClick={onClear}>{tr("Effacer", "Clear")}</Button>}
          {time && <Button type="button" disabled={!selected} onClick={() => onChoose(`${selected}T${hour}:${minute}`)}>{tr("Valider", "Confirm")}</Button>}
        </div>
      )}
    </div>
  );
}
