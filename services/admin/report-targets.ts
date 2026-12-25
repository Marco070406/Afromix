import { prisma } from "@/lib/prisma";

export interface ReportTarget {
  label: string;
  /** Page où voir le contenu, ou null s'il n'en a pas */
  href: string | null;
  /** Contenu déjà retiré, ou compte déjà suspendu */
  removed: boolean;
}

interface TargetRef {
  targetType: string;
  targetId: string;
}

const EXCERPT_LENGTH = 160;

export const reportTargetKey = (ref: TargetRef): string => `${ref.targetType}:${ref.targetId}`;

/** Retrouve ce que visent des signalements, en une requête par type (absent = supprimé depuis). */
export async function resolveReportTargets(refs: TargetRef[]): Promise<Map<string, ReportTarget>> {
  const where = (type: string) => ({
    id: { in: refs.filter((r) => r.targetType === type).map((r) => r.targetId) },
  });
  const content = { id: true, title: true, status: true, artist: { select: { slug: true } } } as const;

  const [mixes, tracks, albums, users, comments] = await Promise.all([
    prisma.mix.findMany({ where: where("MIX"), select: { id: true, title: true, status: true, slug: true } }),
    prisma.track.findMany({ where: where("TRACK"), select: content }),
    prisma.album.findMany({ where: where("ALBUM"), select: content }),
    prisma.user.findMany({
      where: where("USER"),
      select: {
        id: true,
        email: true,
        deletedAt: true,
        profile: { select: { displayName: true } },
        artistProfile: { select: { slug: true, stageName: true } },
      },
    }),
    prisma.comment.findMany({
      where: where("COMMENT"),
      select: { id: true, content: true, mix: { select: { slug: true } } },
    }),
  ]);

  const entry = (targetType: string, targetId: string, target: ReportTarget): [string, ReportTarget] => [
    reportTargetKey({ targetType, targetId }),
    target,
  ];

  return new Map([
    ...mixes.map((m) => entry("MIX", m.id, { label: m.title, href: `/mixes/${m.slug}`, removed: m.status === "REMOVED" })),
    ...tracks.map((t) => entry("TRACK", t.id, { label: t.title, href: `/artists/${t.artist.slug}`, removed: t.status === "REMOVED" })),
    ...albums.map((a) => entry("ALBUM", a.id, { label: a.title, href: `/artists/${a.artist.slug}`, removed: a.status === "REMOVED" })),
    ...users.map((u) =>
      entry("USER", u.id, {
        label: u.artistProfile?.stageName ?? u.profile?.displayName ?? u.email,
        href: u.artistProfile ? `/artists/${u.artistProfile.slug}` : `/users/${u.id}`,
        removed: u.deletedAt !== null,
      })
    ),
    ...comments.map((c) =>
      entry("COMMENT", c.id, {
        label: c.content.length > EXCERPT_LENGTH ? `${c.content.slice(0, EXCERPT_LENGTH)}…` : c.content,
        href: c.mix ? `/mixes/${c.mix.slug}` : null,
        removed: false,
      })
    ),
  ]);
}
