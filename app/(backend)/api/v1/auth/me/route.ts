import { clearAuthCookies, getSession, isCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok, unauthorized, badRequest, forbidden, serverError } from "@/lib/response";
import { limitOrNull } from "@/lib/redis";
import { deleteAccount } from "@/services/users/delete-account";
import { cookies } from "next/headers";
import { z } from "zod";
import { httpUrl, imageUrl } from "@/lib/validations/common";
import { deleteUnusedFiles } from "@/services/files";
import { refuseInvalidFiles } from "@/services/uploads";

const updateProfileSchema = z.object({
  displayName: z.string().min(2, "Le nom doit comporter au moins 2 caractères").max(60).optional(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: imageUrl().optional().nullable().or(z.literal("")),
  country: z.string().max(2).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  website: httpUrl().optional().nullable().or(z.literal("")),
});

export async function GET(): Promise<Response> {
  const session = await getSession();
  if (!session) {
    // Visiteur sans session : réponse normale, sans erreur ni tentative de renouvellement.
    // Avec un jeton de renouvellement, le 401 déclenche le refresh côté client.
    const cookieStore = await cookies();
    return cookieStore.has("afromix_refresh") ? unauthorized() : ok(null);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      passwordHash: true,
      deletedAt: true,
      role: true,
      profile: {
        select: {
          displayName: true,
          avatarUrl: true,
          bio: true,
          country: true,
          city: true,
          website: true,
        },
      },
      artistProfile: {
        select: { id: true, slug: true, stageName: true, avatarUrl: true },
      },
      twoFactor: { select: { enabledAt: true } },
    },
  });

  if (!user || user.deletedAt || !isCurrentSession(session, user)) return unauthorized();

  return ok({
    id: user.id,
    email: user.email,
    role: user.role,
    emailVerified: !!user.emailVerified,
    profile: user.profile,
    artistProfile: user.artistProfile,
    // Administrateurs seulement : l'écran d'administration demande le code s'il manque
    twoFactor:
      user.role === "ADMIN"
        ? { method: user.twoFactor?.enabledAt ? "app" : "email", verified: session.role === "ADMIN" }
        : null,
  });
}

export async function PATCH(req: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await req.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0]?.message ?? "Données invalides");
  }

  const { displayName, bio, avatarUrl, country, city, website } = parsed.data;

  try {
    const refused = await refuseInvalidFiles(avatarUrl);
    if (refused) return refused;
    const previous =
      avatarUrl !== undefined
        ? await prisma.profile.findUnique({ where: { userId: session.sub }, select: { avatarUrl: true } })
        : null;

    const profile = await prisma.profile.upsert({
      where: { userId: session.sub },
      create: {
        userId: session.sub,
        displayName: displayName ?? "Utilisateur",
        bio: bio ?? null,
        avatarUrl: avatarUrl || null,
        country: country ?? null,
        city: city ?? null,
        website: website || null,
      },
      update: {
        ...(displayName !== undefined && { displayName }),
        ...(bio !== undefined && { bio: bio || null }),
        ...(avatarUrl !== undefined && { avatarUrl: avatarUrl || null }),
        ...(country !== undefined && { country: country || null }),
        ...(city !== undefined && { city: city || null }),
        ...(website !== undefined && { website: website || null }),
      },
    });

    if (previous?.avatarUrl !== profile.avatarUrl) await deleteUnusedFiles(previous?.avatarUrl);
    return ok({ profile });
  } catch (error) {
    console.error("[PATCH /api/v1/auth/me]", error);
    return serverError("Impossible de mettre à jour le profil");
  }
}

const deleteAccountSchema = z.object({ password: z.string().min(1).max(200) });

/** Suppression définitive du compte connecté, confirmée par le mot de passe. */
export async function DELETE(req: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  const limited = await limitOrNull("account-delete", session.sub, 5, 15 * 60);
  if (limited) return limited;

  const parsed = deleteAccountSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Mot de passe requis");

  try {
    const result = await deleteAccount(session.sub, parsed.data.password);
    // 403 et non 401 : le client renouvellerait la session et enverrait la demande deux fois
    if (result === "WRONG_PASSWORD") return forbidden("Mot de passe incorrect");
    if (result === "ADMIN_FORBIDDEN") return forbidden("Un compte administrateur ne peut pas être supprimé ici");
    if (result === "NOT_FOUND") return unauthorized();

    await clearAuthCookies();
    return ok({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/v1/auth/me]", error);
    return serverError("Impossible de supprimer le compte");
  }
}

