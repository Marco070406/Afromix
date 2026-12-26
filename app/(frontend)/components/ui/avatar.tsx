"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/app/(frontend)/lib/utils";

interface AvatarProps {
  src?: string | null;
  name: string;
  /** Largeur affichée la plus grande, en pixels, pour charger la bonne image */
  size?: number;
  priority?: boolean;
  /** Taille et taille du texte, par exemple « h-10 w-10 text-sm » */
  className?: string;
}

/** Portrait rond, ou initiale quand l'image manque ou ne charge pas. Décoratif : le nom est écrit à côté. */
export function Avatar({ src, name, size = 40, priority, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className={cn("relative flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-sm font-bold text-white", className)}
    >
      {src && !failed ? (
        <Image src={src} alt="" fill sizes={`${size}px`} priority={priority} className="object-cover" onError={() => setFailed(true)} />
      ) : (
        name.trim().charAt(0).toUpperCase() || "A"
      )}
    </span>
  );
}
