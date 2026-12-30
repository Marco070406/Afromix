/** Codes à 6 chiffres des applications d'authentification (TOTP, RFC 6238 : SHA-1, 30 secondes). */
import crypto from "crypto";

const STEP_SECONDS = 30;
const DIGITS = 6;
/** Un code reste accepté une période avant et après, pour les téléphones mal réglés. */
const WINDOW_STEPS = 1;
const SECRET_BYTES = 20;
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export const generateTotpSecret = (): Buffer => crypto.randomBytes(SECRET_BYTES);

export function toBase32(bytes: Uint8Array): string {
  const bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, "0")).join("");
  const groups = bits.match(/.{1,5}/g) ?? [];
  return groups.map((group) => BASE32[parseInt(group.padEnd(5, "0"), 2)]).join("");
}

export const currentStep = (now = Date.now()): number => Math.floor(now / 1000 / STEP_SECONDS);

export function totpAt(secret: Uint8Array, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = crypto.createHmac("sha1", secret).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const value = digest.readUInt32BE(offset) & 0x7fffffff;
  return (value % 10 ** DIGITS).toString().padStart(DIGITS, "0");
}

/** Période à laquelle correspond le code, ou null. L'appelant refuse une période déjà utilisée. */
export function matchTotp(secret: Uint8Array, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const given = Buffer.from(code);
  const center = currentStep(now);
  for (let step = center - WINDOW_STEPS; step <= center + WINDOW_STEPS; step++) {
    if (crypto.timingSafeEqual(Buffer.from(totpAt(secret, step)), given)) return step;
  }
  return null;
}

/** Adresse lue dans le QR code. SHA-1, 6 chiffres et 30 secondes sont les réglages par défaut des applications. */
export function totpUri(secret: Uint8Array, account: string): string {
  return `otpauth://totp/AfroMix:${encodeURIComponent(account)}?secret=${toBase32(secret)}&issuer=AfroMix`;
}
