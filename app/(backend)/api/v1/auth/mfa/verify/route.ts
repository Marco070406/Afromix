import { clearPendingMfaCookie, getPendingMfaUserId, getSession, setAuthCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorCodeSchema } from "@/lib/validations/auth";
import { writeAuditLog } from "@/services/admin";
import { checkSecondFactor, SECOND_FACTOR_LIMIT, twoFactorState } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/verify — body : { code } (e-mail, application ou code de secours)
 * Seconde étape de connexion d'un administrateur, après le mot de passe. Sert aussi à une
 * session déjà ouverte sans les droits d'administration.
 */
export async function POST(request: Request): Promise<Response> {
  const userId = (await getPendingMfaUserId()) ?? (await getSession())?.sub;
  if (!userId) return unauthorized();

  const limited = await limitOrNull(SECOND_FACTOR_LIMIT.scope, userId, SECOND_FACTOR_LIMIT.attempts, SECOND_FACTOR_LIMIT.seconds);
  if (limited) return limited;

  const parsed = twoFactorCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Code invalide");

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, passwordHash: true, deletedAt: true } });
    if (!user || user.deletedAt) return unauthorized();

    if (user.role !== "ADMIN") return forbidden();

    const { claim } = await twoFactorState(userId);
    const factor = await checkSecondFactor(userId, parsed.data.code);
    if (!factor) return badRequest("Code invalide");

    if (factor === "recovery") {
      await writeAuditLog(userId, "USE_RECOVERY_CODE", "USER", userId, undefined, clientIp(request.headers));
    }
    await setAuthCookies(user, claim);
    await clearPendingMfaCookie();
    return ok({ verified: true });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/verify]", error);
    return serverError();
  }
}
