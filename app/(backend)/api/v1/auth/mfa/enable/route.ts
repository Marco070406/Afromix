import { getSession, isCurrentSession, setAuthCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorCodeSchema } from "@/lib/validations/auth";
import { writeAuditLog } from "@/services/admin";
import { enableTwoFactor, mfaClaim } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/enable — body : { code }
 * Remplace le code par e-mail par celui de l'application, après un premier code juste.
 * Les codes de secours ne sont renvoyés qu'ici, une seule fois.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  // Code par e-mail déjà saisi : sinon le mot de passe seul suffirait à enregistrer un téléphone
  if (session.role !== "ADMIN") return forbidden();

  const limited = await limitOrNull("mfa-enable", session.sub, 10, 15 * 60);
  if (limited) return limited;

  const parsed = twoFactorCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Code invalide");

  try {
    const user = await prisma.user.findUnique({ where: { id: session.sub }, select: { id: true, role: true, passwordHash: true, deletedAt: true } });
    if (!user || user.deletedAt || !isCurrentSession(session, user)) return unauthorized();
    if (user.role !== "ADMIN") return forbidden();

    const enabled = await enableTwoFactor(session.sub, parsed.data.code);
    if (!enabled) return badRequest("Code invalide");

    await writeAuditLog(session.sub, "ENABLE_TWO_FACTOR", "USER", session.sub, undefined, clientIp(request.headers));
    await setAuthCookies(user, mfaClaim(enabled.enabledAt));
    return ok({ recoveryCodes: enabled.recoveryCodes });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/enable]", error);
    return serverError();
  }
}
