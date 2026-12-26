"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, Library, ListMusic, Upload, User, type LucideIcon } from "lucide-react";
import { cn } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface NavItem {
  /** Section qui rend l'onglet actif */
  section: string;
  href: string;
  icon: LucideIcon;
  label: string;
}

/** Barre d'onglets du téléphone. Les pages privées mènent à la connexion pour un visiteur. */
export function BottomNav() {
  const pathname = usePathname();
  const { user, isArtist } = useAuth();
  const { t } = useI18n();
  const priv = (href: string) => (user ? href : "/login");

  const items: NavItem[] = [
    { section: "/", href: "/", icon: Home, label: t("nav.home") },
    { section: "/explore", href: "/explore", icon: Compass, label: t("nav.explore") },
    isArtist
      ? { section: "/upload", href: "/upload", icon: Upload, label: t("nav.upload") }
      : { section: "/playlists", href: priv("/playlists"), icon: ListMusic, label: t("nav.playlists") },
    { section: "/library", href: priv("/library"), icon: Library, label: t("nav.library") },
    { section: "/profile", href: priv("/profile"), icon: User, label: t("nav.profile") },
  ];

  return (
    <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-safe lg:hidden">
      <ul className="flex h-15 items-stretch px-1">
        {items.map(({ section, href, icon: Icon, label }) => {
          const active = section === "/" ? pathname === "/" : pathname.startsWith(section);
          return (
            <li key={section} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 active:scale-95",
                  active ? "font-semibold text-white" : "text-subtle"
                )}
              >
                {active && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 bg-brand-gradient animate-fade-in" />}
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="max-w-full truncate px-0.5 text-[11px]">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
