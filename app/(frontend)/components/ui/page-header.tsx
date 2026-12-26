import Link from "next/link";
import { cn } from "@/app/(frontend)/lib/utils";

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Boutons alignés à droite sur ordinateur, sous le titre sur téléphone */
  actions?: React.ReactNode;
  className?: string;
}

/** En-tête commun à toutes les pages : titre d'affiche, une phrase, les actions. */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="type-poster break-words text-5xl text-white sm:text-6xl">{title}</h1>
        {description && <p className="mt-3 max-w-[60ch] text-pretty text-sm text-muted sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

interface SectionHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  href?: string;
  linkText?: string;
  className?: string;
}

/** Titre de section, avec un lien facultatif vers la page complète. */
export function SectionHeader({ title, description, href, linkText, className }: SectionHeaderProps) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {href && linkText && (
        <Link
          href={href}
          className="flex-shrink-0 py-2 text-sm font-medium text-muted underline decoration-line-strong underline-offset-4 hover:text-white hover:decoration-brand"
        >
          {linkText}
        </Link>
      )}
    </div>
  );
}
