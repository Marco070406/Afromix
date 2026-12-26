"use client";

import Link from "next/link";
import { useState } from "react";
import { Globe, Lock, Trash2 } from "lucide-react";
import { Button } from "@/app/(frontend)/components/ui/button";
import { PlaylistCover } from "@/app/(frontend)/components/playlists/playlist-cover";
import type { PlaylistSummary } from "@/app/(frontend)/lib/api/playlists";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface PlaylistRowProps {
  playlist: PlaylistSummary;
  /** Affiche la suppression, avec une confirmation sur place */
  onDelete?: (id: string) => void;
}

export function PlaylistRow({ playlist, onDelete }: PlaylistRowProps) {
  const { tr } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const VisibilityIcon = playlist.isPublic ? Globe : Lock;
  const plural = playlist.itemCount > 1 ? "s" : "";

  return (
    <li className="group relative flex flex-wrap items-center gap-x-4 border-t border-line py-3">
      <PlaylistCover src={playlist.coverUrl} size={72} className="h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]" />
      <div className="min-w-0 flex-1">
        <Link
          href={`/playlists/${playlist.id}`}
          className="block truncate font-display text-lg font-bold text-white underline-offset-4 [font-stretch:84%] after:absolute after:inset-0 group-hover:underline sm:text-xl"
        >
          {playlist.title}
        </Link>
        {playlist.description && <p className="truncate text-sm text-muted">{playlist.description}</p>}
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
          <VisibilityIcon aria-hidden className="h-3.5 w-3.5" />
          {playlist.isPublic ? tr("Publique", "Public") : tr("Privée", "Private")},{" "}
          {playlist.itemCount} {tr(`titre${plural}`, `track${plural}`)}
        </p>
      </div>
      {onDelete && !confirming && (
        <Button variant="ghost" size="icon" className="z-10" onClick={() => setConfirming(true)} aria-label={tr(`Supprimer ${playlist.title}`, `Delete ${playlist.title}`)}>
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
      {onDelete && confirming && (
        <div role="group" aria-label={tr("Confirmer la suppression", "Confirm deletion")} className="z-10 flex w-full justify-end gap-2 pt-3 animate-fade-in sm:w-auto sm:pt-0">
          <Button size="sm" variant="ghost" autoFocus onClick={() => setConfirming(false)}>{tr("Garder", "Keep")}</Button>
          <Button size="sm" variant="danger" onClick={() => { onDelete(playlist.id); setConfirming(false); }}>{tr("Supprimer", "Delete")}</Button>
        </div>
      )}
    </li>
  );
}
