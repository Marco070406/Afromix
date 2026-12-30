/** Double vérification des administrateurs : activation, contrôle des codes et codes de secours. */
import crypto from "crypto";
import QRCode from "qrcode";
import { JWT_SECRET } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import { consumeEmailOtp } from "./tokens";
import { generateTotpSecret, matchTotp, toBase32, totpUri } from "./totp";

/** Essais de code par compte, communs à la connexion et au changement de téléphone */
export const SECOND_FACTOR_LIMIT = { scope: "mfa-code", attempts: 5, seconds: 15 * 60 };

const RECOVERY_CODE_COUNT = 8;
const RECOVERY_CODE_BYTES = 10; // 16 caractères, soit 80 bits : impossible à deviner
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Clés distinctes de celle des sessions, tirées du même secret serveur
const deriveKey = (purpose: string) => Buffer.from(crypto.hkdfSync("sha256", JWT_SECRET, "", purpose, 32));
const encryptionKey = deriveKey("afromix-two-factor-secret");
const recoveryKey = deriveKey("afromix-recovery-codes");

/** Le secret est chiffré et lié à son compte : une copie de la base ne permet pas de générer des codes. */
function encryptSecret(userId: string, secret: Buffer): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey, iv).setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([cipher.update(secret), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

function decryptSecret(userId: string, stored: string): Buffer {
  const raw = Buffer.from(stored, "base64");
  const decipher = crypto
    .createDecipheriv("aes-256-gcm", encryptionKey, raw.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES })
    .setAAD(Buffer.from(userId))
    .setAuthTag(raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  return Buffer.concat([decipher.update(raw.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
}

const normalizeRecoveryCode = (code: string) => code.toUpperCase().replace(/[^A-Z2-7]/g, "");

const hashRecoveryCode = (userId: string, code: string) =>
  crypto.createHmac("sha256", recoveryKey).update(`${userId}:${normalizeRecoveryCode(code)}`).digest("hex");

const generateRecoveryCode = () => toBase32(crypto.randomBytes(RECOVERY_CODE_BYTES)).match(/.{4}/g)!.join("-");

export type TwoFactorMethod = "app" | "email";

const EMAIL_CLAIM = 1;

/**
 * Marque inscrite dans la session après la double vérification. Elle change avec la méthode ou le
 * téléphone enregistré : les sessions ouvertes auparavant perdent alors leurs droits.
 */
export const mfaClaim = (enabledAt: Date | null | undefined): number => enabledAt?.getTime() ?? EMAIL_CLAIM;

/** Méthode d'un administrateur : son application si elle est activée, sinon un code par e-mail. */
export async function twoFactorState(userId: string): Promise<{ method: TwoFactorMethod; claim: number }> {
  const row = await prisma.twoFactor.findUnique({ where: { userId }, select: { enabledAt: true } });
  return { method: row?.enabledAt ? "app" : "email", claim: mfaClaim(row?.enabledAt) };
}

export interface TwoFactorSetup {
  /** Clé à saisir à la main si le QR code ne peut pas être lu */
  secret: string;
  qrCode: string;
}

/** Prépare une clé, sans effet avant la saisie d'un premier code. Null si déjà activée. */
export async function startTwoFactorSetup(userId: string, email: string): Promise<TwoFactorSetup | null> {
  const secret = generateTotpSecret();
  const encrypted = encryptSecret(userId, secret);

  // La condition sur enabledAt empêche de remplacer une clé active, même par deux demandes simultanées
  const replaced = await prisma.twoFactor.updateMany({
    where: { userId, enabledAt: null },
    data: { secret: encrypted, lastStep: null },
  });
  if (replaced.count === 0) {
    const inserted = await prisma.twoFactor.createMany({ data: [{ userId, secret: encrypted }], skipDuplicates: true });
    if (inserted.count === 0) return null;
  }

  const qrCode = await QRCode.toDataURL(totpUri(secret, email), { errorCorrectionLevel: "M", margin: 2, width: 240 });
  return { secret: toBase32(secret), qrCode };
}

/** Active la clé préparée si le code est juste. Renvoie les codes de secours, montrés une seule fois. */
export async function enableTwoFactor(userId: string, code: string): Promise<{ recoveryCodes: string[]; enabledAt: Date } | null> {
  const row = await prisma.twoFactor.findUnique({ where: { userId } });
  if (!row || row.enabledAt) return null;

  const step = matchTotp(decryptSecret(userId, row.secret), code);
  if (step === null) return null;

  const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, generateRecoveryCode);
  const enabledAt = new Date();
  const enabled = await prisma.twoFactor.updateMany({
    where: { userId, enabledAt: null, secret: row.secret },
    data: {
      enabledAt,
      lastStep: step,
      recoveryCodes: recoveryCodes.map((value) => hashRecoveryCode(userId, value)),
    },
  });
  return enabled.count === 1 ? { recoveryCodes, enabledAt } : null;
}

export type SecondFactor = "code" | "recovery";

/** Contrôle le code reçu par e-mail, celui de l'application ou un code de secours. Chacun ne sert qu'une fois. */
export async function checkSecondFactor(userId: string, code: string): Promise<SecondFactor | null> {
  const row = await prisma.twoFactor.findUnique({ where: { userId } });
  if (!row?.enabledAt) return (await consumeEmailOtp(userId, code, "login")).ok ? "code" : null;

  const step = matchTotp(decryptSecret(userId, row.secret), code);
  if (step !== null) {
    const used = await prisma.twoFactor.updateMany({
      where: { userId, enabledAt: row.enabledAt, OR: [{ lastStep: null }, { lastStep: { lt: step } }] },
      data: { lastStep: step },
    });
    return used.count === 1 ? "code" : null;
  }

  const hash = hashRecoveryCode(userId, code);
  if (!row.recoveryCodes.includes(hash)) return null;
  const used = await prisma.twoFactor.updateMany({
    where: { userId, recoveryCodes: { equals: row.recoveryCodes } },
    data: { recoveryCodes: row.recoveryCodes.filter((value) => value !== hash) },
  });
  return used.count === 1 ? "recovery" : null;
}

export async function removeTwoFactor(userId: string): Promise<void> {
  await prisma.twoFactor.deleteMany({ where: { userId } });
}
