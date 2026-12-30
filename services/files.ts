import { prisma } from "@/lib/prisma";
import { cdnUrl, copyToNewAddress, deleteStoredUrl } from "@/lib/storage";

/** Une adresse peut être réutilisée ailleurs : ne garder que celles dont plus rien ne dépend. */
async function keepUnreferenced(urls: string[]): Promise<string[]> {
  const audioUrl = { in: urls };
  const coverUrl = { in: urls };
  const avatarUrl = { in: urls };
  const files = { where: { OR: [{ audioUrl }, { coverUrl }] }, select: { audioUrl: true, coverUrl: true } };
  const covers = { where: { coverUrl }, select: { coverUrl: true } };
  const rows = await Promise.all([
    prisma.profile.findMany({ where: { avatarUrl }, select: { avatarUrl: true } }),
    prisma.artistProfile.findMany({
      where: { OR: [{ avatarUrl }, { bannerUrl: { in: urls } }] },
      select: { avatarUrl: true, bannerUrl: true },
    }),
    prisma.mix.findMany(files),
    prisma.track.findMany(files),
    prisma.album.findMany(covers),
    prisma.playlist.findMany(covers),
    prisma.event.findMany(covers),
  ]);
  const used = new Set<unknown>(rows.flat().flatMap((row) => Object.values(row)));
  return urls.filter((url) => !used.has(url));
}

/**
 * Efface des fichiers envoyés, sauf ceux dont un autre contenu dépend encore : l'adresse
 * enregistrée vient du client et peut désigner le fichier de quelqu'un d'autre.
 * À appeler après la mise à jour ou la suppression de la ligne en base.
 */
export async function deleteUnusedFiles(...candidates: (string | null | undefined)[]): Promise<void> {
  const urls = [...new Set(candidates.filter((url): url is string => !!url))];
  if (urls.length === 0) return;
  await Promise.all((await keepUnreferenced(urls)).map(deleteStoredUrl));
}

type AudioAddress = { audioKey?: string; audioUrl?: string };

async function newAudioAddress(audioUrl: string): Promise<AudioAddress> {
  try {
    const moved = await copyToNewAddress(audioUrl);
    return moved ? { audioKey: moved.key, audioUrl: moved.url } : {};
  } catch (err) {
    // Un retrait ne doit jamais être bloqué par le stockage : le contenu est masqué quand même
    console.error("[audio] l'ancienne adresse d'un contenu masqué reste valable", err);
    return {};
  }
}

/**
 * Enregistre un changement de statut. Quand le contenu cesse d'être public, son audio change
 * d'adresse : celle que des visiteurs ont pu copier ne fonctionne plus.
 */
export async function saveHidingAudio<T>(
  current: { status: string; audioUrl: string | null },
  nextStatus: string | undefined,
  save: (audio: AudioAddress) => Promise<T>
): Promise<T> {
  const isHiding = current.status === "PUBLISHED" && !!nextStatus && nextStatus !== "PUBLISHED";
  if (!isHiding || !current.audioUrl) return save({});

  const audio = await newAudioAddress(current.audioUrl);
  let saved: T;
  try {
    saved = await save(audio);
  } catch (err) {
    if (audio.audioUrl) await deleteUnusedFiles(audio.audioUrl);
    throw err;
  }
  if (audio.audioUrl) await deleteUnusedFiles(current.audioUrl);
  return saved;
}

/** Même règle pour un fichier audio, connu par sa clé. */
export async function deleteUnusedAudio(key: string | null | undefined): Promise<void> {
  if (key) await deleteUnusedFiles(cdnUrl(key));
}
