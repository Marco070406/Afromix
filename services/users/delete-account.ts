import { prisma } from "@/lib/prisma";
import { cacheDelPattern } from "@/lib/redis";
import { deleteStoredUrl } from "@/lib/storage";
import { verifyPassword } from "@/services/auth/password";

export type DeleteAccountResult = "DELETED" | "NOT_FOUND" | "WRONG_PASSWORD" | "ADMIN_FORBIDDEN";

/** Listes et fiches publiques où un DJ supprimé pourrait encore apparaître */
const PUBLIC_CACHE_PATTERNS = [
  "artists:*", "mixes:*", "tracks:*", "albums:*", "trending:*", "popular:*",
  "new-releases:*", "search:*", "genres:*", "similar:*", "recommendations:*", "foryou:*",
];

/** Adresses de tous les fichiers envoyés par ce compte. */
async function collectFileUrls(userId: string): Promise<string[]> {
  const artist = { userId };
  const [profile, artistProfile, mixes, tracks, albums, playlists, events] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { avatarUrl: true } }),
    prisma.artistProfile.findUnique({ where: { userId }, select: { avatarUrl: true, bannerUrl: true } }),
    prisma.mix.findMany({ where: { artist }, select: { audioUrl: true, coverUrl: true } }),
    prisma.track.findMany({ where: { artist }, select: { audioUrl: true, coverUrl: true } }),
    prisma.album.findMany({ where: { artist }, select: { coverUrl: true } }),
    prisma.playlist.findMany({ where: { userId }, select: { coverUrl: true } }),
    prisma.event.findMany({ where: { OR: [{ createdById: userId }, { artist }] }, select: { coverUrl: true } }),
  ]);
  const urls = [profile, artistProfile, ...mixes, ...tracks, ...albums, ...playlists, ...events].flatMap((row) =>
    row ? Object.values(row) : []
  );
  return [...new Set(urls.filter((url): url is string => !!url))];
}

/** Une adresse d'image peut être réutilisée ailleurs : ne garder que celles dont plus rien ne dépend. */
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
 * Efface le compte et ses données. Les relations en cascade du schéma suppriment profil, mixes,
 * playlists, commentaires, likes, abonnements et notifications ; le reste est traité ici.
 * Les réservations acceptées restent chez le DJ, qui en a besoin pour honorer la prestation.
 */
async function eraseUserRows(userId: string): Promise<void> {
  await prisma.$transaction([
    // Compteurs décrémentés (et non recomptés) comme le font les routes likes, follows et comments
    prisma.$executeRaw`UPDATE "mixes" m SET "likeCount" = GREATEST(0, m."likeCount" - x.n)
      FROM (SELECT "mixId", COUNT(*)::int AS n FROM "likes" WHERE "userId" = ${userId} GROUP BY "mixId") x
      WHERE m."id" = x."mixId"`,
    prisma.$executeRaw`UPDATE "tracks" t SET "likeCount" = GREATEST(0, t."likeCount" - x.n)
      FROM (SELECT "trackId", COUNT(*)::int AS n FROM "likes" WHERE "userId" = ${userId} GROUP BY "trackId") x
      WHERE t."id" = x."trackId"`,
    prisma.$executeRaw`UPDATE "mixes" m SET "commentCount" = GREATEST(0, m."commentCount" - x.n)
      FROM (SELECT "mixId", COUNT(*)::int AS n FROM "comments"
            WHERE "userId" = ${userId} AND "parentId" IS NULL GROUP BY "mixId") x
      WHERE m."id" = x."mixId"`,
    prisma.$executeRaw`UPDATE "tracks" t SET "commentCount" = GREATEST(0, t."commentCount" - x.n)
      FROM (SELECT "trackId", COUNT(*)::int AS n FROM "comments"
            WHERE "userId" = ${userId} AND "parentId" IS NULL GROUP BY "trackId") x
      WHERE t."id" = x."trackId"`,
    prisma.$executeRaw`UPDATE "artist_profiles" a SET "followerCount" = GREATEST(0, a."followerCount" - 1)
      FROM "follows" f WHERE f."followerId" = ${userId} AND a."userId" = f."followingId"`,
    prisma.bookingInquiry.deleteMany({ where: { senderId: userId, status: { not: "ACCEPTED" } } }),
    prisma.event.deleteMany({ where: { createdById: userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
}

/** Supprime définitivement un compte à la demande de son titulaire, après vérification du mot de passe. */
export async function deleteAccount(userId: string, password: string): Promise<DeleteAccountResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, passwordHash: true, deletedAt: true, artistProfile: { select: { id: true } } },
  });
  // Un compte suspendu ne peut pas s'effacer pour échapper à la modération
  if (!user?.passwordHash || user.deletedAt) return "NOT_FOUND";
  if (!(await verifyPassword(password, user.passwordHash))) return "WRONG_PASSWORD";
  // Supprimer un administrateur effacerait aussi son journal d'actions
  if (user.role === "ADMIN") return "ADMIN_FORBIDDEN";

  const urls = await collectFileUrls(userId);
  await eraseUserRows(userId);

  // Le compte n'existe plus : un échec de nettoyage est journalisé sans faire échouer la demande
  try {
    if (urls.length > 0) await Promise.all((await keepUnreferenced(urls)).map(deleteStoredUrl));
    if (user.artistProfile) await Promise.all(PUBLIC_CACHE_PATTERNS.map(cacheDelPattern));
  } catch (error) {
    console.error("[deleteAccount] nettoyage incomplet", error);
  }
  return "DELETED";
}
