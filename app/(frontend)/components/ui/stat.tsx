import { Skeleton } from "./skeleton";
import { cn } from "@/app/(frontend)/lib/utils";

interface StatProps {
  label: string;
  value: React.ReactNode;
  /** Évolution en pourcentage par rapport à la période précédente */
  growth?: number | null;
  loading?: boolean;
}

/** Chiffre clé, en grand et condensé comme sur une affiche. */
export function Stat({ label, value, growth, loading }: StatProps) {
  return (
    <div className="border-t border-line-strong pt-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {loading
          ? <Skeleton className="h-11 w-24" />
          : <span className="type-poster text-5xl text-white tabular-nums sm:text-6xl">{value}</span>}
        {!loading && growth != null && (
          <span className={cn("text-sm font-semibold tabular-nums", growth >= 0 ? "text-emerald-400" : "text-red-400")}>
            {growth >= 0 ? "+" : "−"}{Math.abs(growth)} %
          </span>
        )}
      </dd>
    </div>
  );
}
