"use client";

import { useState } from "react";
import { toast } from "sonner";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { formatDuration } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export interface TracklistDraftItem {
  title: string;
  artistName: string;
  startSec: number;
}

const EMPTY_ENTRY = { title: "", artist: "", time: "00:00" };

/** « mm:ss » ou « hh:mm:ss » en secondes ; un nombre seul est lu comme des secondes. */
function parseTimestamp(value: string): number {
  return value.split(":").reduce((total, part) => total * 60 + (parseInt(part, 10) || 0), 0);
}

interface StepTracklistProps {
  mixId: string;
  items: readonly TracklistDraftItem[];
  onAdd: (item: TracklistDraftItem) => void;
  onBack: () => void;
  onNext: () => void;
}

export function StepTracklist({ mixId, items, onAdd, onBack, onNext }: StepTracklistProps) {
  const { tr } = useI18n();
  const [entry, setEntry] = useState(EMPTY_ENTRY);
  const [adding, setAdding] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = entry.title.trim();
    if (!title) return;
    const artistName = entry.artist.trim();
    const startSec = parseTimestamp(entry.time);
    setAdding(true);
    try {
      await mixesApi.addToTracklist(mixId, { title, artistName: artistName || undefined, position: items.length, startSec });
      onAdd({ title, artistName, startSec });
      setEntry((current) => ({ ...EMPTY_ENTRY, time: current.time }));
    } catch {
      toast.error(tr("Impossible d'ajouter ce morceau", "Could not add this track"));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      <StepTitle
        title={tr("Détaillez la tracklist", "Fill in the tracklist")}
        description={tr("Facultatif. Les auditeurs pourront sauter directement à chaque morceau.", "Optional. Listeners will be able to jump straight to each track.")}
      />
      <form onSubmit={add} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_6.5rem_auto]">
        <Input label={tr("Morceau", "Track")} placeholder="City Boys" required value={entry.title} onChange={(e) => setEntry({ ...entry, title: e.target.value })} />
        <Input label={tr("Artiste", "Artist")} placeholder="Burna Boy" value={entry.artist} onChange={(e) => setEntry({ ...entry, artist: e.target.value })} />
        <Input label={tr("Début", "Start")} placeholder="12:30" value={entry.time} onChange={(e) => setEntry({ ...entry, time: e.target.value })} className="tabular-nums" />
        <Button type="submit" variant="secondary" isLoading={adding}>{tr("Ajouter", "Add")}</Button>
      </form>
      {items.length > 0 ? (
        <ol className="mt-8 border-b border-line">
          {items.map((item, i) => (
            <li key={`${i}-${item.title}`} className="flex items-center gap-4 border-t border-line py-3 animate-fade-in">
              <span className="w-6 flex-shrink-0 text-sm text-muted tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{item.title}</p>
                {item.artistName && <p className="truncate text-sm text-muted">{item.artistName}</p>}
              </div>
              <span className="text-sm text-zinc-200 tabular-nums">{formatDuration(item.startSec)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-8 border-t border-line pt-4 text-sm text-muted">{tr("Aucun morceau pour l'instant.", "No tracks yet.")}</p>
      )}
      <StepFooter onBack={onBack}>
        <Button onClick={onNext}>{tr("Continuer vers la publication", "Continue to publish")}</Button>
      </StepFooter>
    </div>
  );
}
