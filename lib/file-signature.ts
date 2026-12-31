/**
 * Reconnaît un fichier par ses premiers octets. Le nom et le type annoncés viennent du
 * navigateur : ils ne prouvent rien sur le contenu.
 */

export type FileKind = "audio" | "image";

/** Assez pour trouver deux trames MP3 de suite, même après des restes d'une trame coupée. */
export const SIGNATURE_BYTES = 16 * 1024;

const PNG_SIGNATURE = "\x89PNG\r\n\x1a\n";

// Débits MP3 (couche III) en kbit/s ; 0 : valeur refusée
const BITRATES_MPEG1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATES_MPEG2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
// Fréquences par version MPEG, dans l'ordre du champ : 2.5, réservé, 2, 1
const SAMPLE_RATES = [[11025, 12000, 8000], [], [22050, 24000, 16000], [44100, 48000, 32000]];
const LAYER_3 = 1;
const MPEG_1 = 3;

/** Longueur de la trame MP3 qui commence à cette position, ou 0 si ce n'en est pas une. */
function mp3FrameLength(bytes: Uint8Array, at: number): number {
  if (at + 4 > bytes.length || bytes[at] !== 0xff || (bytes[at + 1] & 0xe0) !== 0xe0) return 0;
  const version = (bytes[at + 1] >> 3) & 3;
  const layer = (bytes[at + 1] >> 1) & 3;
  const bitrate = (version === MPEG_1 ? BITRATES_MPEG1 : BITRATES_MPEG2)[bytes[at + 2] >> 4];
  const sampleRate = SAMPLE_RATES[version][(bytes[at + 2] >> 2) & 3];
  if (layer !== LAYER_3 || !bitrate || !sampleRate) return 0;
  const padding = (bytes[at + 2] >> 1) & 1;
  return Math.floor(((version === MPEG_1 ? 144 : 72) * bitrate * 1000) / sampleRate) + padding;
}

/** Deux trames qui se suivent exactement : un hasard est quasi impossible. */
function hasMp3Frames(bytes: Uint8Array): boolean {
  for (let at = 0; at < bytes.length; at++) {
    const length = mp3FrameLength(bytes, at);
    if (length && mp3FrameLength(bytes, at + length)) return true;
  }
  return false;
}

/** Étiquette ID3v2 (titre, pochette…) placée avant le son d'un MP3. */
function hasId3Tag(bytes: Uint8Array): boolean {
  if (bytes.length < 10) return false;
  const [major, revision] = [bytes[3], bytes[4]];
  return major >= 2 && major <= 4 && revision !== 0xff && bytes.subarray(6, 10).every((byte) => byte < 0x80);
}

/** Type réel d'un fichier accepté par AfroMix, ou null pour tout autre contenu. */
export function detectFileKind(bytes: Uint8Array): FileKind | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  const [start, format] = [text(0, 4), text(8, 12)];

  if (text(0, 8) === PNG_SIGNATURE || text(0, 3) === "\xff\xd8\xff") return "image";
  if (start === "RIFF" && format === "WEBP") return "image";

  if ((start === "RIFF" || start === "RF64") && format === "WAVE") return "audio";
  if (start === "FORM" && (format === "AIFF" || format === "AIFC")) return "audio";
  if (start === "fLaC" || start === "OggS") return "audio";
  if (text(0, 3) === "ID3" && hasId3Tag(bytes)) return "audio";
  return hasMp3Frames(bytes) ? "audio" : null;
}
