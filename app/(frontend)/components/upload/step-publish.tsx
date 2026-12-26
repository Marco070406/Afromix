"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { MixDraft } from "@/app/(frontend)/components/upload/step-details";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { Button } from "@/app/(frontend)/components/ui/button";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { formatDuration, genreLabel, MIX_TYPE_LABELS } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface StepPublishProps {
  draft: MixDraft;
  artistName: string;
  duration: number | null;
  trackCount: number;
  onBack: () => void;
}

export function StepPublish({ draft, artistName, duration, trackCount, onBack }: StepPublishProps) {
  const { language, tr } = useI18n();
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);
  const { title, genre, subGenre, mixType } = draft.details;

  const publish = async () => {
    setPublishing(true);
    try {
      await mixesApi.update(draft.id, { status: "PUBLISHED" });
      toast.success(tr("Mix publié", "Mix published"));
      router.push(`/mixes/${draft.slug}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tr("La publication a échoué", "Publishing failed"));
      setPublishing(false);
    }
  };

  const rows = [
    { label: tr("Titre", "Title"), value: title },
    { label: "DJ", value: artistName },
    { label: tr("Genre", "Genre"), value: genreLabel(genre, language) },
    { label: tr("Sous-genre", "Sub-genre"), value: subGenre },
    { label: tr("Type de set", "Type of set"), value: MIX_TYPE_LABELS[mixType] ?? mixType },
    { label: tr("Durée", "Length"), value: duration ? formatDuration(duration) : null },
    { label: "Tracklist", value: tr(`${trackCount} morceau${trackCount > 1 ? "x" : ""}`, `${trackCount} track${trackCount === 1 ? "" : "s"}`) },
  ].filter((row) => row.value);

  return (
    <div>
      <StepTitle title={tr("Vérifiez et publiez", "Check and publish")} description={tr("Une fois publié, le mix est visible par tout le monde.", "Once published, everyone can see the mix.")} />
      <dl className="border-b border-line">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-6 border-t border-line py-3.5">
            <dt className="flex-shrink-0 text-sm text-muted">{row.label}</dt>
            <dd className="min-w-0 break-words text-right font-semibold text-white">{row.value}</dd>
          </div>
        ))}
      </dl>
      <StepFooter onBack={onBack}>
        <Button size="lg" onClick={publish} isLoading={publishing}>{tr("Publier le mix", "Publish the mix")}</Button>
      </StepFooter>
    </div>
  );
}
