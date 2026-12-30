import { clearAuthCookies, setAuthCookies, setPendingMfaCookie } from "@/lib/auth";
import { sendLoginCode } from "./login-code";
import { twoFactorState, type TwoFactorMethod } from "./two-factor";

/**
 * Ouvre la session d'un compte dont l'identité vient d'être prouvée (mot de passe ou code e-mail).
 * Un administrateur n'obtient qu'un laissez-passer court : sa session s'ouvre après un second
 * code, reçu par e-mail ou affiché par son application. Renvoie alors la méthode à utiliser.
 */
export async function openSession(user: { id: string; role: string }): Promise<{ twoFactor: TwoFactorMethod | null }> {
  if (user.role !== "ADMIN") {
    await setAuthCookies(user.id, user.role);
    return { twoFactor: null };
  }

  const { method } = await twoFactorState(user.id);
  await clearAuthCookies();
  await setPendingMfaCookie(user.id);
  if (method === "email") await sendLoginCode(user.id);
  return { twoFactor: method };
}
