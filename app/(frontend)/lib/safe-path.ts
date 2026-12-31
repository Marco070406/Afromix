import type { LoginStep } from "./api/auth";

/** Page où revenir après la connexion : seulement une page du site, jamais une adresse extérieure. */
export function safePath(path: string | null, fallback = "/"): string {
  return path && /^\/(?![/\\])/.test(path) ? path : fallback;
}

/** Écran du second code des administrateurs, après le mot de passe. */
export function twoFactorPath({ twoFactor, codeSent }: LoginStep, from: string): string {
  const params = new URLSearchParams({ method: twoFactor ?? "email", from, ...(!codeSent && { sent: "0" }) });
  return `/two-factor?${params}`;
}
