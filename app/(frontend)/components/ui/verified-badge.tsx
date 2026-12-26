"use client";

import { BadgeCheck } from "lucide-react";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

/** Pastille de profil vérifié, placée à côté du nom (jamais rognée par l'avatar rond). */
export function VerifiedBadge({ className }: { className?: string }) {
  const { tr } = useI18n();
  const label = tr("Profil vérifié", "Verified profile");
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex flex-shrink-0 text-brand", className)}>
      <BadgeCheck aria-hidden className="h-[1.15em] w-[1.15em] fill-current stroke-bg" />
    </span>
  );
}
