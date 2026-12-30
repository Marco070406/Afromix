import { prisma } from "@/lib/prisma";
import type { OwnMix } from "@/types/api";

const MAX_OWN_MIXES = 500;

/** Mixes d'un DJ pour son espace de gestion : tous les statuts, sans cache. */
export async function listOwnMixes(artistId: string): Promise<OwnMix[]> {
  const mixes = await prisma.mix.findMany({
    where: { artistId },
    orderBy: { createdAt: "desc" },
    take: MAX_OWN_MIXES,
    select: {
      id: true, slug: true, title: true, description: true, coverUrl: true, audioUrl: true,
      genre: true, mixType: true, tags: true, status: true, playCount: true, publishedAt: true, createdAt: true,
    },
  });
  return mixes.map(({ audioUrl, publishedAt, createdAt, ...mix }) => ({
    ...mix,
    hasAudio: !!audioUrl,
    publishedAt: publishedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
  }));
}
