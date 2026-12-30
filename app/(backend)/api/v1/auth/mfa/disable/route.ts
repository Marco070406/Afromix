import { getSession, setAuthCookies } from "@/lib/auth";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorCodeSchema } from "@/lib/validations/auth";
import { writeAuditLog } from "@/services/admin";
import { checkSecondFactor, removeTwoFactor, SECOND_FACTOR_LIMIT } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/disable — body : { code }
 * Retire le téléphone enregistré, pour en changer. L'administration se referme
 * jusqu'à l'enregistrement du suivant.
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
    if (!(await checkSecondFactor(session.sub, parsed.data.code))) return badRequest("Code invalide");
    await removeTwoFactor(session.sub);
    await writeAuditLog(session.sub, "DISABLE_TWO_FACTOR", "USER", session.sub, undefined, clientIp(request.headers));
    await setAuthCookies(session.sub, session.role);
    return ok({ disabled: true });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/disable]", error);
    return serverError();
  }
}
