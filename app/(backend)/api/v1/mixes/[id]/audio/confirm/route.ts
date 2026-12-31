import { cdnUrl, isStorageConfigured } from "@/lib/storage";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok, badRequest, unauthorized, forbidden, notFound, serverError } from "@/lib/response";
import { z } from "zod";
import { storageKey } from "@/lib/validations/upload";
import { deleteUnusedAudio } from "@/services/files";
import { refuseInvalidFiles } from "@/services/uploads";

const confirmSchema = z.object({
  key: storageKey("mixes"),
  durationSec: z.number().int().positive().optional(),
  // Forme d'onde calculée dans le navigateur à l'envoi : 500 valeurs de 0 à 100
  waveform: z.array(z.number().int().min(0).max(100)).length(500).optional(),
});

// POST /api/v1/mixes/[id]/audio/confirm
// Appelé après que le client a terminé le PUT sur l'URL presignée.
// Persiste audioKey + audioUrl sur le mix, passe le statut à PROCESSING.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  const session = await getSession();
  if (!session) return unauthorized();

  if (!isStorageConfigured()) {
    return badRequest("Storage non configuré.");
  }

  const artistProfile = await prisma.artistProfile.findUnique({
    where: { userId: session.sub },
    select: { id: true },
  });

  const mix = await prisma.mix.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: { id: true, audioKey: true, status: true },
  });

  if (!mix) return notFound("Mix not found");

  if (session.role !== "ADMIN" && (!artistProfile || !(await prisma.mix.findFirst({ where: { id: mix.id, artistId: artistProfile.id } })))) {
    return forbidden("Not authorized");
  }

  let body: unknown;
  try { body = await request.json(); } catch { return badRequest("Invalid JSON body"); }

  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation error", parsed.error.flatten().fieldErrors);
  }

  const { key, durationSec, waveform } = parsed.data;

  try {
    const refused = await refuseInvalidFiles(cdnUrl(key));
    if (refused) return refused;

    const audioUrl = cdnUrl(key);

    const updated = await prisma.mix.update({
      where: { id: mix.id },
      data: {
        audioKey: key,
        audioUrl,
        status: mix.status === "REMOVED" ? "REMOVED" : "PROCESSING", // l'audio est uploadé, en attente de traitement FFmpeg
        ...(durationSec != null && { durationSec }),
        // Nouvel audio : l'ancienne forme d'onde ne correspond plus
        waveform: waveform ?? [],
      },
      select: { id: true, slug: true, audioUrl: true, audioKey: true, status: true, durationSec: true },
    });

    // Supprime l'ancien fichier audio s'il existe
    if (mix.audioKey !== key) await deleteUnusedAudio(mix.audioKey);

    return ok({
      audioUrl: updated.audioUrl,
      audioKey: updated.audioKey,
      status: updated.status,
      durationSec: updated.durationSec,
      message: "Audio uploadé. Le fichier est en cours de traitement.",
    });
  } catch (err) {
    console.error("[POST /api/v1/mixes/[id]/audio/confirm]", err);
    return serverError();
  }
}
