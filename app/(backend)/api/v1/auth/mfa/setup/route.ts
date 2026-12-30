import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { limitOrNull } from "@/lib/redis";
import { badRequest, conflict, forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { twoFactorSetupSchema } from "@/lib/validations/auth";
import { verifyPassword } from "@/services/auth/password";
import { startTwoFactorSetup } from "@/services/auth/two-factor";

/**
 * POST /api/v1/auth/mfa/setup — body : { password }
 * Prépare le passage du code par e-mail à une application et renvoie le QR code à scanner.
 * Le mot de passe est redemandé : une session volée ne suffit pas à enregistrer un téléphone.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  // Code par e-mail déjà saisi : sinon le mot de passe seul suffirait à enregistrer un téléphone
  if (session.role !== "ADMIN") return forbidden();

  const limited = await limitOrNull("mfa-setup", session.sub, 5, 15 * 60);
  if (limited) return limited;

  const parsed = twoFactorSetupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Mot de passe requis");

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      select: { email: true, role: true, passwordHash: true, deletedAt: true },
    });
    if (!user?.passwordHash || user.deletedAt) return unauthorized();
    if (user.role !== "ADMIN") return forbidden();
    if (!(await verifyPassword(parsed.data.password, user.passwordHash))) return forbidden("Mot de passe incorrect");

    const setup = await startTwoFactorSetup(session.sub, user.email);
    return setup ? ok(setup) : conflict("La double vérification est déjà activée");
  } catch (error) {
    console.error("[POST /api/v1/auth/mfa/setup]", error);
    return serverError();
  }
}
