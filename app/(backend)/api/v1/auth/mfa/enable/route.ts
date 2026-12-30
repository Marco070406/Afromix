import { getSession, setAuthCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorCodeSchema } from "@/lib/validations/auth";
import { writeAuditLog } from "@/services/admin";
import { enableTwoFactor } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/enable — body : { code }
 * Active la double vérification avec un premier code, puis ouvre les droits d'administration.
 * Les codes de secours ne sont renvoyés qu'ici, une seule fois.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  const limited = await limitOrNull("mfa-enable", session.sub, 10, 15 * 60);
  if (limited) return limited;

  const parsed = twoFactorCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Code invalide");

  try {
    const user = await prisma.user.findUnique({ where: { id: session.sub }, select: { role: true, deletedAt: true } });
    if (!user || user.deletedAt) return unauthorized();
    if (user.role !== "ADMIN") return forbidden();

    const enabled = await enableTwoFactor(session.sub, parsed.data.code);
    if (!enabled) return badRequest("Code invalide");

    await writeAuditLog(session.sub, "ENABLE_TWO_FACTOR", "USER", session.sub, undefined, clientIp(request.headers));
    await setAuthCookies(session.sub, user.role, enabled.enabledAt);
    return ok({ recoveryCodes: enabled.recoveryCodes });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/enable]", error);
    return serverError();
  }
}
