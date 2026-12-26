"use client";

import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export type Period = "7d" | "30d" | "90d" | "1y";

interface PeriodPickerProps {
  value: Period;
  onChange: (period: Period) => void;
}

export function PeriodPicker({ value, onChange }: PeriodPickerProps) {
  const { tr } = useI18n();
  const periods: Array<{ id: Period; label: string }> = [
    { id: "7d", label: tr("7 jours", "7 days") },
    { id: "30d", label: tr("30 jours", "30 days") },
    { id: "90d", label: tr("90 jours", "90 days") },
    { id: "1y", label: tr("1 an", "1 year") },
  ];
  return (
    <ChipRow label={tr("Période", "Period")}>
      {periods.map((p) => <Chip key={p.id} selected={value === p.id} onClick={() => onChange(p.id)}>{p.label}</Chip>)}
    </ChipRow>
  );
}
