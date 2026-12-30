"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { canvasToPng, COVER_PRESETS, drawCover } from "@/app/(frontend)/components/upload/cover-art";
import { FileDrop } from "@/app/(frontend)/components/upload/file-drop";
import type { MixDraft } from "@/app/(frontend)/components/upload/step-details";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { checkImage, IMAGE_ACCEPT, putWithProgress, uploadErrorMessage } from "@/app/(frontend)/lib/upload-image";
import { cn, genreLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type CoverMode = "upload" | "generate";

interface StepCoverProps {
  draft: MixDraft;
  artistName: string;
  /** Pochette actuelle, affichée tant qu'aucune image n'est choisie */
  currentUrl?: string | null;
  onBack?: () => void;
  /** Absent quand la pochette n'est pas une étape de l'envoi */
  onSkip?: () => void;
  onNext: () => void;
}

export function StepCover({ draft, artistName, currentUrl, onBack, onSkip, onNext }: StepCoverProps) {
  const { language, tr } = useI18n();
  const [mode, setMode] = useState<CoverMode>("upload");
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [preset, setPreset] = useState(COVER_PRESETS[0]);
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { title, genre } = draft.details;

  useEffect(() => {
    if (mode !== "generate" || !canvasRef.current) return;
    void drawCover(canvasRef.current, preset, { title, artist: artistName, genre: genreLabel(genre, language) });
  }, [mode, preset, title, genre, artistName, language]);

  const previewUrl = image?.url ?? currentUrl;

  const pickImage = (file: File) => {
    if (image) URL.revokeObjectURL(image.url);
    setImage({ file, url: URL.createObjectURL(file) });
  };

  const save = async () => {
    setSaving(true);
    try {
      const file = mode === "generate" && canvasRef.current ? await canvasToPng(canvasRef.current, `${draft.slug}-artwork`) : image?.file;
      if (!file) return;
      checkImage(file);
      const { data } = await mixesApi.presignCover(draft.id, file.type);
      await putWithProgress(data.uploadUrl, file);
      await mixesApi.confirmCover(draft.id, data.key);
      toast.success(tr("Pochette enregistrée", "Artwork saved"));
      onNext();
    } catch (err) {
      console.error(err);
      toast.error(uploadErrorMessage(err, tr));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <StepTitle title={tr("Choisissez la pochette", "Choose the artwork")} description={tr("Une image carrée, visible partout sur le site.", "A square image, shown everywhere on the site.")} />
      <Tabs
        label={tr("Type de pochette", "Artwork type")}
        tabs={[
          { id: "upload", label: tr("Mon image", "My image") },
          { id: "generate", label: tr("Créer une pochette", "Create artwork") },
        ]}
        active={mode}
        onChange={setMode}
        className="mb-6"
      />
      {mode === "upload" ? (
        <FileDrop
          accept={IMAGE_ACCEPT}
          title={image ? image.file.name : tr("Déposez votre image ici", "Drop your image here")}
          hint={tr("JPEG, PNG ou WebP, 1400 × 1400 pixels conseillés", "JPEG, PNG or WebP, 1400 × 1400 pixels recommended")}
          buttonLabel={image ? tr("Changer d'image", "Change image") : tr("Choisir une image", "Choose an image")}
          onFile={pickImage}
          preview={previewUrl && (
            // Aperçu local (URL blob) : next/image n'apporte rien ici
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="" className="h-40 w-40 flex-shrink-0 rounded-xl object-cover" />
          )}
        />
      ) : (
        <div className="grid gap-6 animate-fade-in sm:grid-cols-[16rem_1fr]">
          <canvas ref={canvasRef} role="img" aria-label={tr(`Pochette de ${title}`, `Artwork for ${title}`)} className="aspect-square w-full max-w-64 rounded-xl bg-surface-3" />
          <div role="group" aria-label={tr("Ambiance", "Mood")} className="flex flex-col gap-1">
            {COVER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={preset.id === p.id}
                onClick={() => setPreset(p)}
                className={cn("flex h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-medium", preset.id === p.id ? "bg-white/[0.1] text-white" : "text-muted hover:bg-white/[0.05] hover:text-white")}
              >
                <span aria-hidden className="flex overflow-hidden rounded-full">
                  {[...p.colors, p.accent].map((color) => <span key={color} className="h-5 w-3" style={{ backgroundColor: color }} />)}
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <StepFooter onBack={onBack}>
        {onSkip && <Button variant="secondary" disabled={saving} onClick={onSkip}>{tr("Passer cette étape", "Skip this step")}</Button>}
        <Button onClick={save} disabled={mode === "upload" && !image} isLoading={saving}>{tr("Enregistrer la pochette", "Save artwork")}</Button>
      </StepFooter>
    </div>
  );
}
