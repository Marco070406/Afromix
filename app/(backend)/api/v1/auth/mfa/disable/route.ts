import { getSession, isCurrentSession, setAuthCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, conflict, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorCodeSchema } from "@/lib/validations/auth";
import { writeAuditLog } from "@/services/admin";
import { checkSecondFactor, mfaClaim, removeTwoFactor, SECOND_FACTOR_LIMIT, twoFactorState } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/disable — body : { code }
 * Retire l'application enregistrée : les codes arrivent de nouveau par e-mail.
 * Les sessions ouvertes sur d'autres appareils perdent leurs droits d'administration.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== "ADMIN") return forbidden();

  const limited = await limitOrNull(SECOND_FACTOR_LIMIT.scope, session.sub, SECOND_FACTOR_LIMIT.attempts, SECOND_FACTOR_LIMIT.seconds);
  if (limited) return limited;

  const parsed = twoFactorCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Code invalide");

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      select: { id: true, role: true, passwordHash: true, deletedAt: true },
    });
    if (!user || user.deletedAt || !isCurrentSession(session, user)) return unauthorized();
    if (user.role !== "ADMIN") return forbidden();

    if ((await twoFactorState(session.sub)).method !== "app") return conflict("Aucune application enregistrée");
    if (!(await checkSecondFactor(session.sub, parsed.data.code))) return badRequest("Code invalide");
    await removeTwoFactor(session.sub);
    await writeAuditLog(session.sub, "DISABLE_TWO_FACTOR", "USER", session.sub, undefined, clientIp(request.headers));
    await setAuthCookies(user, mfaClaim(null));
    return ok({ disabled: true });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/disable]", error);
    return serverError();
  }
}
