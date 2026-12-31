import { detectFileKind, SIGNATURE_BYTES } from "@/lib/file-signature";
import { badRequest, unprocessable } from "@/lib/response";
import { locateStoredFile, readObjectStart } from "@/lib/storage";
import { deleteUnusedFiles } from "@/services/files";

async function refuseFile(url: string): Promise<Response | null> {
  const file = locateStoredFile(url);
  if (file === "external") return badRequest("Fichier externe refusé : envoyez le fichier depuis AfroMix.");
  if (file === "invalid") return badRequest("Adresse de fichier invalide.");

  const start = await readObjectStart(file.key, SIGNATURE_BYTES);
  if (!start) return badRequest("Fichier introuvable : relancez l'envoi.");

  const expected = /^(mixes|tracks)\//.test(file.key) ? "audio" : "image";
  if (detectFileKind(start) === expected) return null;

  await deleteUnusedFiles(url);
  return unprocessable(
    expected === "audio"
      ? "Ce fichier n'est pas un vrai fichier audio. Formats acceptés : MP3, WAV, AIFF, FLAC ou OGG."
      : "Ce fichier n'est pas une vraie image. Formats acceptés : JPEG, PNG ou WebP."
  );
}

/**
 * À appeler avant d'enregistrer l'adresse d'un fichier : le navigateur l'envoie directement au
 * stockage, c'est donc ici que son contenu est vérifié. Renvoie l'erreur à retourner, ou null.
 * Un faux fichier est effacé. Une adresse hors de notre stockage est refusée.
 */
export async function refuseInvalidFiles(...urls: (string | null | undefined)[]): Promise<Response | null> {
  const refusals = await Promise.all(urls.filter((url): url is string => !!url).map(refuseFile));
  return refusals.find((refusal) => refusal !== null) ?? null;
}
