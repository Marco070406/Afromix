/**
 * Sélecteurs Prisma réutilisés dans plusieurs services.
 * Centralise les champs retournés pour garantir la cohérence des types API.
 */

/** Artiste dont le compte n'est pas suspendu : à inclure dans tout ce qui est public. */
export const activeArtist = { user: { deletedAt: null } } as const;

/** Contenu visible du public : publié, et son artiste n'est pas suspendu. */
export const publicContent = { status: "PUBLISHED", artist: activeArtist } as const;

/** Titre de playlist ou favori dont le mix ou le morceau est visible du public. */
export const withPublicContent = {
  OR: [{ mix: publicContent }, { track: publicContent }],
};

/** Artiste visible du public, au besoin limité à un pays ou à une ville. */
export const activeArtistFrom = ({ country, city }: { country?: string; city?: string }) => ({
  ...activeArtist,
  ...(country && { country }),
  ...(city && { city: { contains: city, mode: "insensitive" as const } }),
});

/**
 * Mix ou morceau d'un sous-genre. Il n'a pas de champ à lui : on le cherche dans
 * les mots-clés, le titre et la description.
 */
export const matchesSubGenre = (subGenre: string) => {
  const text = { contains: subGenre, mode: "insensitive" as const };
  return {
    OR: [
      { tags: { hasSome: [subGenre, subGenre.toLowerCase(), subGenre.toUpperCase()] } },
      { title: text },
      { description: text },
    ],
  };
};

/** Champs de base d'un artiste — utilisé dans les listes, mixes, tracks, etc. */
export const artistSelect = {
  id: true,
  userId: true,    // requis pour toggleFollow côté frontend
  slug: true,
  stageName: true,
  avatarUrl: true,
  country: true,
  verified: true,
  followerCount: true,
  genres: true,
  availableForBooking: true,
} as const;

/** Champs complets d'un artiste — utilisé dans le détail artiste */
export const artistDetailSelect = {
  ...artistSelect,
  bannerUrl: true,
  bio: true,
  city: true,
  website: true,
  instagram: true,
  soundcloud: true,
  twitter: true,
  youtube: true,
  tiktok: true,
  spotify: true,
  verificationStatus: true,
  bookingEmail: true,
  bookingPhone: true,
  bookingNotes: true,
  availableForBooking: true,
} as const;
