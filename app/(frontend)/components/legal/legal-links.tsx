"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LEGAL_LINKS } from "@/app/(frontend)/lib/legal";
import { cn } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface LegalLinksProps {
  className?: string;
  onNavigate?: () => void;
}

/** Liens vers les pages légales : menu latéral, menu du téléphone et bas de ces pages. */
export function LegalLinks({ className, onNavigate }: LegalLinksProps) {
  const { tr } = useI18n();
  const pathname = usePathname();

  return (
    <nav aria-label={tr("Informations légales", "Legal information")} className={cn("flex flex-wrap gap-x-4", className)}>
      {LEGAL_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={onNavigate}
          aria-current={pathname === link.href ? "page" : undefined}
          className="py-1.5 text-xs text-muted hover:text-white aria-[current=page]:text-white"
        >
          {tr(link.fr, link.en)}
        </Link>
      ))}
    </nav>
  );
}
