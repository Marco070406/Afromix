import { cn } from "@/app/(frontend)/lib/utils";

interface ChipProps {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}

/** Filtre à bascule : blanc plein quand il est actif. */
export function Chip({ selected, onClick, children, className }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "h-10 flex-shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-medium active:scale-[0.97]",
        selected ? "bg-white text-black" : "bg-surface-2 text-zinc-200 hover:bg-surface-3 hover:text-white",
        className
      )}
    >
      {children}
    </button>
  );
}

/** Rangée de filtres : défile d'un bord à l'autre sur téléphone, passe à la ligne sur ordinateur. */
export function ChipRow({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:flex-wrap lg:px-0", className)}
    >
      {children}
    </div>
  );
}
