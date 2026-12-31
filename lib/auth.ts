import crypto from "crypto";
import { cookies } from "next/headers";
import { SignJWT } from "jose";
import { JWT_SECRET, verifyTypedToken, type TokenType } from "@/lib/jwt";

// ─── Config ───────────────────────────────────────────────────────────────────

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "30d";
const COOKIE_NAME_ACCESS = "afromix_access";
const COOKIE_NAME_REFRESH = "afromix_refresh";
const COOKIE_NAME_MFA = "afromix_mfa";
const MFA_PENDING_SECONDS = 10 * 60;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string;   // userId
  role: string;
  /** Double vérification passée : voir mfaClaim() dans services/auth/two-factor.ts. Absent sinon. */
  mfa?: number;
  /** Empreinte du mot de passe à l'ouverture de la session : voir isCurrentSession() */
  pwd?: string;
  iat?: number;
  exp?: number;
}

/** Compte dont on ouvre la session */
export interface SessionUser {
  id: string;
  role: string;
  passwordHash: string | null;
}

// ─── Mot de passe et sessions ─────────────────────────────────────────────────

/** Change avec le mot de passe, sans rien révéler de son empreinte bcrypt (le jeton est lisible par son porteur). */
function passwordMark(user: Pick<SessionUser, "id" | "passwordHash">): string {
  return crypto.createHmac("sha256", JWT_SECRET).update(`session:${user.id}:${user.passwordHash ?? ""}`).digest("base64url");
}

/** Faux si le mot de passe a changé depuis l'ouverture de la session : l'appareil doit se reconnecter. */
export function isCurrentSession(session: JwtPayload, user: Pick<SessionUser, "id" | "passwordHash">): boolean {
  return session.pwd === passwordMark(user);
}

// ─── JWT helpers ──────────────────────────────────────────────────────────────

export async function signAccessToken(payload: Omit<JwtPayload, "iat" | "exp">) {
  return new SignJWT({ ...payload, typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(JWT_SECRET);
}

export async function signRefreshToken(payload: Pick<JwtPayload, "sub" | "mfa" | "pwd">) {
  return new SignJWT({ ...payload, typ: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_TTL)
    .sign(JWT_SECRET);
}

/** Vérifie un jeton du type attendu (par défaut : accès). */
export async function verifyToken(token: string, type: TokenType = "access"): Promise<JwtPayload | null> {
  return verifyTypedToken<JwtPayload>(token, type);
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────

/** `mfa` : à fournir seulement si la double vérification a été passée. */
export async function setAuthCookies(user: SessionUser, mfa?: number) {
  const pwd = passwordMark(user);
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ sub: user.id, role: user.role, mfa, pwd }),
    signRefreshToken({ sub: user.id, mfa, pwd }),
  ]);

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME_ACCESS, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15, // 15 min
  });

  cookieStore.set(COOKIE_NAME_REFRESH, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return { accessToken, refreshToken };
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME_ACCESS);
  cookieStore.delete(COOKIE_NAME_REFRESH);
  cookieStore.delete(COOKIE_NAME_MFA);
}

/** Mot de passe accepté, code encore attendu : ce jeton n'ouvre aucune session. */
export async function setPendingMfaCookie(userId: string) {
  const token = await new SignJWT({ sub: userId, typ: "mfa" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MFA_PENDING_SECONDS}s`)
    .sign(JWT_SECRET);
  (await cookies()).set(COOKIE_NAME_MFA, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MFA_PENDING_SECONDS,
  });
}

export async function getPendingMfaUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE_NAME_MFA)?.value;
  return token ? ((await verifyToken(token, "mfa"))?.sub ?? null) : null;
}

export async function clearPendingMfaCookie() {
  (await cookies()).delete(COOKIE_NAME_MFA);
}

// ─── Session helpers ──────────────────────────────────────────────────────────

/**
 * Reads the access token from cookies and returns the decoded payload.
 * Returns null if no valid token is found.
 * Safe to call from Server Components and Route Handlers.
 *
 * Un administrateur qui n'a pas passé la double vérification est traité comme un simple
 * utilisateur : tous les contrôles `role === "ADMIN"` du site lui sont donc fermés.
 */
export async function getSession(): Promise<JwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME_ACCESS)?.value;
  if (!token) return null;
  const session = await verifyToken(token);
  return session?.role === "ADMIN" && !session.mfa ? { ...session, role: "USER" } : session;
}

/**
 * Like getSession() but throws a 401-style error if no session exists.
 * Use in Route Handlers that require authentication.
 */
export async function requireSession(): Promise<JwtPayload> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Unauthorized", 401);
  }
  return session;
}

/**
 * Requires the user to have a specific role.
 */
export async function requireRole(role: string): Promise<JwtPayload> {
  const session = await requireSession();
  if (session.role !== role) {
    throw new AuthError("Forbidden", 403);
  }
  return session;
}

/** Un contenu non publié n'est visible que de son auteur et des admins. */
export function canViewContent(
  status: string,
  ownerUserId: string | null | undefined,
  session: Pick<JwtPayload, "sub" | "role"> | null
): boolean {
  if (status === "PUBLISHED") return true;
  return !!session && (session.sub === ownerUserId || session.role === "ADMIN");
}

// ─── Auth error ───────────────────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number = 401
  ) {
    super(message);
    this.name = "AuthError";
  }
}

// ─── Password helpers (delegated to services/auth) ───────────────────────────
// bcryptjs is imported in services/auth/password.ts to keep this file edge-safe.
