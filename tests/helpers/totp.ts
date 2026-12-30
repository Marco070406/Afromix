import { currentStep, totpAt } from "@/services/auth/totp";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function fromBase32(text: string): Uint8Array {
  const bits = Array.from(text, (char) => ALPHABET.indexOf(char).toString(2).padStart(5, "0")).join("");
  return Uint8Array.from(bits.match(/.{8}/g) ?? [], (byte) => parseInt(byte, 2));
}

/** Code qu'afficherait l'application d'authentification, décalé de `offset` périodes de 30 secondes. */
export const totpCode = (secret: string, offset = 0): string => totpAt(fromBase32(secret), currentStep() + offset);
