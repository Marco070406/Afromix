import { api } from "./client";

/** Résultat d'une connexion : `twoFactor` si un second code est attendu, `codeSent` faux si son e-mail n'est pas parti */
export interface LoginStep {
  twoFactor: TwoFactorMethod | null;
  codeSent: boolean;
}

/** Second code des administrateurs : reçu par e-mail, ou affiché par leur application */
export type TwoFactorMethod = "app" | "email";

export interface MeResponse {
  id: string;
  email: string;
  role: "USER" | "ARTIST" | "ADMIN";
  emailVerified: boolean;
  profile: {
    displayName: string;
    avatarUrl: string | null;
    bio?: string | null;
    country?: string | null;
    city?: string | null;
    website?: string | null;
  } | null;
  artistProfile?: {
    id: string;
    slug: string;
    stageName: string;
    avatarUrl: string | null;
  } | null;
  /** Administrateurs seulement. `verified` : double vérification passée pour cette session */
  twoFactor: { method: TwoFactorMethod; verified: boolean } | null;
}

export interface UpdateProfileInput {
  displayName?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  country?: string | null;
  city?: string | null;
  website?: string | null;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  role: "USER" | "ARTIST";
}

export const authApi = {
  me: () => api.get<MeResponse | null>("/auth/me"),

  updateProfile: (input: UpdateProfileInput) =>
    api.patch<{ profile: NonNullable<MeResponse["profile"]> }>("/auth/me", input),

  /** Suppression définitive du compte connecté */
  deleteAccount: (password: string) => api.delete<{ deleted: true }>("/auth/me", { password }),

  login: (email: string, password: string) =>
    api.post<{ userId: string; email: string; role: string } & LoginStep>(
      "/auth/login",
      { email, password }
    ),

  // L'inscription n'ouvre pas de session : l'adresse doit d'abord être confirmée par code
  register: (input: RegisterInput) =>
    api.post<{ userId: string; email: string; role: string; emailVerified: false; verificationRequired: true }>(
      "/auth/register",
      input
    ),

  /** Valide le code à 6 chiffres reçu par e-mail ; ouvre la session en cas de succès */
  verifyEmail: (email: string, code: string) =>
    api.post<{ userId: string; role: string; emailVerified: true } & LoginStep>("/auth/verify-email", { email, code }),

  /** Prépare le passage à une application : QR code à scanner, sans effet avant enableTwoFactor */
  setupTwoFactor: (password: string) => api.post<{ secret: string; qrCode: string }>("/auth/mfa/setup", { password }),

  enableTwoFactor: (code: string) => api.post<{ recoveryCodes: string[] }>("/auth/mfa/enable", { code }),

  /** Envoie un nouveau code de connexion par e-mail */
  sendTwoFactorCode: () => api.post<{ sent: true }>("/auth/mfa/send"),

  /** Seconde étape de connexion : code reçu par e-mail, de l'application ou de secours */
  verifyTwoFactor: (code: string) => api.post<{ verified: true }>("/auth/mfa/verify", { code }),

  disableTwoFactor: (code: string) => api.post<{ disabled: true }>("/auth/mfa/disable", { code }),

  logout: () => api.post<{ message: string }>("/auth/logout"),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>("/auth/forgot-password", { email }),

  resetPassword: (token: string, password: string) =>
    api.post<{ message: string }>("/auth/reset-password", { token, password }),

  resendVerification: (email: string) =>
    api.post<{ message: string }>("/auth/verify-email/resend", { email }),
};
