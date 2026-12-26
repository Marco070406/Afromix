"use client";

import { Check } from "lucide-react";
import { FileDrop } from "@/app/(frontend)/components/upload/file-drop";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { AUDIO_TYPES, type AudioUpload } from "@/app/(frontend)/components/upload/use-audio-upload";
import { Button } from "@/app/(frontend)/components/ui/button";
import { formatDuration } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const BYTES_PER_MB = 1024 * 1024;

interface StepAudioProps {
  mixId: string;
  audio: AudioUpload;
  onBack: () => void;
  onNext: () => void;
}

export function StepAudio({ mixId, audio, onBack, onNext }: StepAudioProps) {
  const { tr } = useI18n();
  const { file, duration, progress, uploading, done } = audio;
  const details = file && [
    `${(file.size / BYTES_PER_MB).toFixed(1)} ${tr("Mo", "MB")}`,
    duration && tr(`durée ${formatDuration(duration)}`, `length ${formatDuration(duration)}`),
  ].filter(Boolean).join(", ");

  return (
    <div>
      <StepTitle title={tr("Ajoutez l'audio", "Add the audio")} description={tr("La durée et la forme d'onde sont calculées automatiquement.", "Length and waveform are worked out automatically.")} />
      {done ? (
        <div className="flex items-center gap-4 rounded-2xl bg-surface p-6 animate-fade-in">
          <Check aria-hidden className="h-7 w-7 flex-shrink-0 text-emerald-400" />
          <div className="min-w-0">
            <p className="text-lg font-semibold text-white">{tr("Audio envoyé", "Audio uploaded")}</p>
            <p className="truncate text-sm text-muted">{file?.name}{duration ? `, ${formatDuration(duration)}` : ""}</p>
          </div>
        </div>
      ) : uploading ? (
        <div className="rounded-2xl bg-surface p-6">
          <p className="type-poster text-7xl text-white tabular-nums">{progress} %</p>
          <div
            role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={tr("Envoi de l'audio", "Audio upload")}
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"
          >
            <div className="h-full origin-left bg-brand-gradient transition-transform duration-200" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <p className="mt-3 text-sm text-muted">{tr("Gardez cette page ouverte pendant l'envoi.", "Keep this page open while it uploads.")}</p>
        </div>
      ) : (
        <FileDrop
          accept={AUDIO_TYPES.join(",")}
          title={file ? file.name : tr("Déposez votre fichier audio ici", "Drop your audio file here")}
          hint={details || tr("MP3, WAV, AIFF, FLAC ou OGG, jusqu'à 500 Mo", "MP3, WAV, AIFF, FLAC or OGG, up to 500 MB")}
          buttonLabel={file ? tr("Changer de fichier", "Change file") : tr("Choisir un fichier", "Choose a file")}
          onFile={audio.select}
        />
      )}
      <StepFooter onBack={uploading ? undefined : onBack}>
        {done
          ? <Button onClick={onNext}>{tr("Continuer vers la pochette", "Continue to artwork")}</Button>
          : <Button disabled={!file} isLoading={uploading} onClick={() => audio.upload(mixId)}>{tr("Envoyer l'audio", "Upload audio")}</Button>}
      </StepFooter>
    </div>
  );
}
