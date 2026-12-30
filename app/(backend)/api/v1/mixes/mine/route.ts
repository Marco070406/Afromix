import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { listOwnMixes } from "@/services/mixes/own";

// GET /api/v1/mixes/mine — tous les mixes du DJ connecté, brouillons compris
export async function GET(): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const artist = await prisma.artistProfile.findUnique({ where: { userId: session.sub }, select: { id: true } });
    if (!artist) return forbidden("Artist profile not found");
    return ok(await listOwnMixes(artist.id));
  } catch (err) {
    console.error("[GET /api/v1/mixes/mine]", err);
    return serverError();
  }
}
