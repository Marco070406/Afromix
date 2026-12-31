import { verifyToken, setAuthCookies, clearAuthCookies, isCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok, unauthorized } from "@/lib/response";
import { mfaClaim } from "@/services/auth/two-factor";
import { cookies } from "next/headers";

const COOKIE_NAME_REFRESH = "afromix_refresh";

/**
 * POST /api/v1/auth/refresh
 * Uses the refresh token cookie to issue a new access token.
 * Also rotates the refresh token for security.
 */
export async function POST(): Promise<Response> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(COOKIE_NAME_REFRESH)?.value;

  if (!refreshToken) return unauthorized();

  const payload = await verifyToken(refreshToken, "refresh");
  if (!payload?.sub) return unauthorized();

  // Le compte doit toujours exister et ne pas être suspendu (deletedAt)
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, passwordHash: true, deletedAt: true, twoFactor: { select: { enabledAt: true } } },
  });

  // Mot de passe changé depuis : les autres appareils doivent se reconnecter
  if (!user || user.deletedAt || !isCurrentSession(payload, user)) {
    await clearAuthCookies();
    return unauthorized();
  }

  // Issue new tokens (both access and refresh are rotated)
  // La double vérification reste acquise tant que la méthode et le téléphone n'ont pas changé
  const claim = mfaClaim(user.twoFactor?.enabledAt);
  await setAuthCookies(user, payload.mfa === claim ? claim : undefined);

  return ok({ refreshed: true });
}
