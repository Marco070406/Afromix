"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { putWithProgress } from "@/app/(frontend)/lib/upload-image";
import { computeWaveform } from "@/app/(frontend)/lib/waveform";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

// Formats et taille acceptés par le serveur (lib/storage.ts)
export const AUDIO_TYPES = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/aiff", "audio/x-aiff", "audio/flac", "audio/ogg"];
const MAX_AUDIO_BYTES = 500 * 1024 * 1024;

export interface AudioUpload {
  file: File | null;
  duration: number | null;
  progress: number;
  uploading: boolean;
  done: boolean;
  select: (file: File) => void;
  upload: (mixId: string) => Promise<void>;
}

function audioErrorMessage(err: unknown, tr: (fr: string, en: string) => string): string {
  if (err instanceof ApiError && err.status === 503) return err.message;
  // Le serveur a lu le fichier : son contenu n'est pas du son
  if (err instanceof ApiError && err.status === 422) {
    return tr("Ce fichier n'est pas un vrai fichier MP3, WAV, AIFF, FLAC ou OGG.", "This file is not a real MP3, WAV, AIFF, FLAC or OGG file.");
  }
  return tr("L'envoi a échoué, réessayez.", "The upload failed, please try again.");
}

/** Choix du fichier audio, lecture de sa durée, calcul de l'onde et envoi. */
export function useAudioUpload(): AudioUpload {
  const { tr } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  // Forme d'onde calculée pendant l'envoi, attendue juste avant la confirmation
  const waveformRef = useRef<Promise<number[] | null> | null>(null);

  const select = (next: File) => {
    // Mêmes règles que le serveur : refus immédiat plutôt qu'après l'envoi
    if (!AUDIO_TYPES.includes(next.type)) {
      toast.error(tr("Format audio non pris en charge : MP3, WAV, AIFF, FLAC ou OGG", "Unsupported audio format: MP3, WAV, AIFF, FLAC or OGG"));
      return;
    }
    if (next.size > MAX_AUDIO_BYTES) {
      toast.error(tr("Fichier trop lourd (500 Mo maximum)", "File too large (500 MB max)"));
      return;
    }
    setFile(next);
    setDuration(null);
    waveformRef.current = computeWaveform(next);

    const probe = document.createElement("audio");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      const seconds = Math.round(probe.duration);
      if (Number.isFinite(seconds) && seconds > 0) setDuration(seconds);
      URL.revokeObjectURL(probe.src);
    };
    probe.src = URL.createObjectURL(next);
  };

  const upload = async (mixId: string) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const { data } = await mixesApi.presignAudio(mixId, file.type);
      await putWithProgress(data.uploadUrl, file, setProgress);
      const waveform = (await waveformRef.current) ?? undefined;
      await mixesApi.confirmAudio(mixId, data.key, duration ?? undefined, waveform);
      setDone(true);
      toast.success(tr("Audio envoyé", "Audio uploaded"));
    } catch (err) {
      console.error(err);
      toast.error(audioErrorMessage(err, tr));
    } finally {
      setUploading(false);
    }
  };

  return { file, duration, progress, uploading, done, select, upload };
}
