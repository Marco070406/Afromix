/** Code de connexion envoyé par e-mail aux administrateurs qui n'utilisent pas d'application. */
import { sendLoginCodeEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";
import { createEmailOtp } from "./tokens";

export type LoginCodeResult = "SENT" | "LIMITED" | "FAILED";

/** Au plus 1 envoi par minute et 5 par heure. Si la limite est atteinte, le code précédent reste valable. */
export async function sendLoginCode(userId: string): Promise<LoginCodeResult> {
  const perMinute = await rateLimit(`login-code-min:${userId}`, 1, 60);
  if (!perMinute.allowed || !(await rateLimit(`login-code-hour:${userId}`, 5, 60 * 60)).allowed) return "LIMITED";

  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
    const result = await sendLoginCodeEmail(user.email, await createEmailOtp(userId, "login"));
    if (!result.ok) console.error("[auth] Login code not sent:", result.error);
    return result.ok ? "SENT" : "FAILED";
  } catch (error) {
    console.error("[auth] Failed to send login code:", error);
    return "FAILED";
  }
}
