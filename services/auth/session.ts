import { clearAuthCookies, setAuthCookies, setPendingMfaCookie } from "@/lib/auth";
import { twoFactorEnabledAt } from "./two-factor";

/**
 * Ouvre la session d'un compte dont l'identité vient d'être prouvée (mot de passe ou code e-mail).
 * Un administrateur protégé par la double vérification n'obtient qu'un laissez-passer court :
 * la session s'ouvre après son code. Sans protection activée, elle s'ouvre sans les droits
 * d'administration (voir getSession), le temps de l'activer.
 */
export async function openSession(user: { id: string; role: string }): Promise<{ twoFactorRequired: boolean }> {
  if (user.role === "ADMIN" && (await twoFactorEnabledAt(user.id))) {
    await clearAuthCookies();
    await setPendingMfaCookie(user.id);
    return { twoFactorRequired: true };
  }
  await setAuthCookies(user.id, user.role);
  return { twoFactorRequired: false };
}
