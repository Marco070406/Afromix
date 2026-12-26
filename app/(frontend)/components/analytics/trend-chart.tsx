"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCount } from "@/app/(frontend)/lib/utils";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

interface TrendChartProps {
  data: readonly object[];
  xKey: string;
  series: readonly ChartSeries[];
  formatX: (value: string | number) => string;
  /** Phrase lue par les lecteurs d'écran à la place du dessin */
  summary: string;
}

const AXIS_TICK = { fontSize: 12, fill: "#A1A1AA" };
const TOOLTIP_STYLE = { background: "#181A21", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12, color: "#FFFFFF", fontSize: 13 };

/** Courbe d'évolution ; la légende n'apparaît que s'il y a plusieurs séries. */
export function TrendChart({ data, xKey, series, formatX, summary }: TrendChartProps) {
  return (
    <figure>
      {series.length > 1 && (
        <figcaption className="mb-4 flex flex-wrap gap-5 text-sm text-zinc-200">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-2">
              <span aria-hidden className="h-1 w-5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
      <div role="img" aria-label={summary} className="h-64 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={[...data]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey={xKey} tickFormatter={formatX} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis tickFormatter={(v: number) => formatCount(v)} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(v) => formatX(v as string | number)}
              formatter={(value, name) => [formatCount(Number(value)), series.find((s) => s.key === name)?.label ?? name]}
            />
            {series.map((s) => (
              <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={0.12} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
