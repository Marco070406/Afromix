import { cn } from "@/app/(frontend)/lib/utils";

interface PanelProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Section de réglages : titre à gauche et contenu à droite sur ordinateur, l'un sous l'autre sur téléphone. */
export function Panel({ title, description, actions, children, className }: PanelProps) {
  return (
    <section className={cn("grid gap-5 border-t border-line py-8 lg:grid-cols-[18rem_1fr] lg:gap-12", className)}>
      <div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        {description && <p className="mt-1 max-w-[52ch] text-pretty text-sm text-muted">{description}</p>}
        {actions && <div className="mt-4">{actions}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
