import { clearAuthCookies, setAuthCookies, setPendingMfaCookie, type SessionUser } from "@/lib/auth";
import { sendLoginCode } from "./login-code";
import { twoFactorState, type TwoFactorMethod } from "./two-factor";

export interface OpenedSession {
  /** Administrateur : méthode du second code, encore attendu. Null si la session est ouverte. */
  twoFactor: TwoFactorMethod | null;
  /** Faux si le code devait partir par e-mail et que l'envoi a échoué */
  codeSent: boolean;
}

/**
 * Ouvre la session d'un compte dont l'identité vient d'être prouvée (mot de passe ou code e-mail).
 * Un administrateur n'obtient qu'un laissez-passer court : sa session s'ouvre après un second
 * code, reçu par e-mail ou affiché par son application. Renvoie alors la méthode à utiliser.
 */
export async function openSession(user: SessionUser): Promise<OpenedSession> {
  if (user.role !== "ADMIN") {
    await setAuthCookies(user);
    return { twoFactor: null, codeSent: true };
  }

  const { method } = await twoFactorState(user.id);
  await clearAuthCookies();
  await setPendingMfaCookie(user.id);
  // « LIMITED » : le code envoyé juste avant reste valable
  const codeSent = method !== "email" || (await sendLoginCode(user.id)) !== "FAILED";
  return { twoFactor: method, codeSent };
}
