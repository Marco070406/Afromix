import { api } from "./client";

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
  twoFactor: { enabled: boolean; verified: boolean } | null;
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
    api.post<{ userId: string; email: string; role: string; twoFactorRequired: boolean }>(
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
    api.post<{ userId: string; role: string; emailVerified: true; twoFactorRequired: boolean }>("/auth/verify-email", { email, code }),

  /** Prépare la double vérification : QR code à scanner, sans effet avant enableTwoFactor */
  setupTwoFactor: (password: string) => api.post<{ secret: string; qrCode: string }>("/auth/mfa/setup", { password }),

  enableTwoFactor: (code: string) => api.post<{ recoveryCodes: string[] }>("/auth/mfa/enable", { code }),

  /** Seconde étape de connexion : code de l'application ou code de secours */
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
