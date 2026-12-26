"use client";

import Image from "next/image";
import { useState } from "react";
import { ListMusic } from "lucide-react";
import { cn } from "@/app/(frontend)/lib/utils";

interface PlaylistCoverProps {
  src?: string | null;
  /** Largeur affichée la plus grande, en pixels */
  size: number;
  priority?: boolean;
  /** Dimensions, par exemple « h-16 w-16 » */
  className?: string;
}

/** Pochette d'une playlist ; décorative, le titre est toujours écrit à côté. */
export function PlaylistCover({ src, size, priority, className }: PlaylistCoverProps) {
  const [failed, setFailed] = useState(false);
  return (
    <span aria-hidden className={cn("relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-3", className)}>
      {src && !failed
        ? <Image src={src} alt="" fill priority={priority} sizes={`${size}px`} className="object-cover" onError={() => setFailed(true)} />
        : <ListMusic className="h-1/3 w-1/3 text-subtle" />}
    </span>
  );
}
