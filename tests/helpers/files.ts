import fs from "fs";
import path from "path";

const text = (value: string) => [...Buffer.from(value, "latin1")];

/** Trois trames MP3 silencieuses : MPEG-1 couche III, 128 kbit/s, 44,1 kHz, 417 octets chacune. */
function mp3Frames(): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(417 * 3);
  for (let i = 0; i < 3; i++) bytes.set([0xff, 0xfb, 0x90, 0x00], i * 417);
  return bytes;
}

export const MP3 = mp3Frames();
export const PNG = new Uint8Array([0x89, ...text("PNG\r\n\x1a\n"), 0, 0, 0, 13, ...text("IHDR")]);
export const HTML = new Uint8Array(text("<!doctype html><script>alert(1)</script>"));

export const storedPath = (key: string): string => path.join(process.cwd(), "public", "uploads", key);

/** Dépose un fichier dans le stockage local de test, sans passer par les routes. */
export function storeFile(key: string, content: Uint8Array): void {
  fs.mkdirSync(path.dirname(storedPath(key)), { recursive: true });
  fs.writeFileSync(storedPath(key), content);
}
