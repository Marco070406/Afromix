import { getPendingMfaUserId, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { conflict, forbidden, ok, serverError, serviceUnavailable, tooManyRequests, unauthorized } from "@/lib/response";
import { sendLoginCode } from "@/services/auth/login-code";
import { twoFactorState } from "@/services/auth/two-factor";

/** POST /api/v1/auth/mfa/send — envoie un nouveau code de connexion à l'adresse de l'administrateur. */
export async function POST(): Promise<Response> {
  const userId = (await getPendingMfaUserId()) ?? (await getSession())?.sub;
  if (!userId) return unauthorized();

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, deletedAt: true } });
    if (!user || user.deletedAt) return unauthorized();
    if (user.role !== "ADMIN") return forbidden();
    if ((await twoFactorState(userId)).method !== "email") return conflict("Ce compte utilise une application");

    const result = await sendLoginCode(userId);
    if (result === "LIMITED") return tooManyRequests();
    if (result === "FAILED") return serviceUnavailable("Envoi impossible");
    return ok({ sent: true });
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/send]", error);
    return serverError();
  }
}
