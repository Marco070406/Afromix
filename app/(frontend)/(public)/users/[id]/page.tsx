import type { Metadata } from "next";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UserProfileView, type PublicUserProfile } from "./user-profile-view";

// Profil public d'un auditeur (lien des notifications « nouvel abonné »).
// Un compte DJ est redirigé vers sa page artiste ; un compte suspendu est introuvable.
const getPublicUser = cache(async (id: string) =>
  prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: {
      createdAt: true,
      artistProfile: { select: { slug: true } },
      profile: { select: { displayName: true, avatarUrl: true, bio: true, city: true, country: true } },
      playlists: {
        where: { isPublic: true },
        orderBy: { updatedAt: "desc" },
        take: 50,
        select: { id: true, title: true, description: true, coverUrl: true, _count: { select: { items: true } } },
      },
      _count: { select: { followings: true } },
    },
  }),
);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getPublicUser(id).catch(() => null);
  if (!user?.profile) return { title: "Profil introuvable", robots: { index: false } };
  const title = user.profile.displayName;
  const description = user.profile.bio ?? `Les playlists de ${title} sur AfroMix.`;
  return { title, description, openGraph: { title, description, type: "profile" } };
}

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getPublicUser(id);
  if (!user) notFound();
  if (user.artistProfile?.slug) redirect(`/artists/${user.artistProfile.slug}`);

  const profile: PublicUserProfile = {
    id,
    displayName: user.profile?.displayName ?? "Auditeur AfroMix",
    avatarUrl: user.profile?.avatarUrl ?? null,
    bio: user.profile?.bio ?? null,
    location: [user.profile?.city, user.profile?.country].filter(Boolean).join(", ") || null,
    memberSince: user.createdAt.toISOString(),
    followingCount: user._count.followings,
    playlists: user.playlists.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      coverUrl: p.coverUrl,
      itemCount: p._count.items,
    })),
  };
  return <UserProfileView profile={profile} />;
}
