import { describe, expect, test } from "vitest";
import { detectFileKind } from "@/lib/file-signature";
import { HTML, MP3, PNG } from "../helpers/files";

const bytes = (...parts: (string | number[] | Uint8Array)[]) =>
  new Uint8Array(parts.flatMap((part) => (typeof part === "string" ? [...Buffer.from(part, "latin1")] : [...part])));
const SIZE = [0, 0, 0, 0];

describe("reconnaissance d'un fichier par son contenu", () => {
  test.each([
    ["MP3", MP3],
    ["MP3 précédé de vide ou de restes d'une trame", bytes(new Uint8Array(900), "reste", MP3)],
    ["MP3 avec étiquette ID3", bytes("ID3", [4, 0, 0, 0, 0, 2, 1], "TIT2")],
    ["WAV", bytes("RIFF", SIZE, "WAVEfmt ")],
    ["WAV de plus de 4 Go", bytes("RF64", SIZE, "WAVEds64")],
    ["AIFF", bytes("FORM", SIZE, "AIFFCOMM")],
    ["AIFF compressé", bytes("FORM", SIZE, "AIFCFVER")],
    ["FLAC", bytes("fLaC", SIZE)],
    ["OGG", bytes("OggS", SIZE)],
  ])("son : %s", (_name, content) => expect(detectFileKind(content)).toBe("audio"));

  test.each([
    ["PNG", PNG],
    ["JPEG", bytes([0xff, 0xd8, 0xff, 0xe0], SIZE, "JFIF")],
    ["WebP", bytes("RIFF", SIZE, "WEBPVP8 ")],
  ])("image : %s", (_name, content) => expect(detectFileKind(content)).toBe("image"));

  test.each([
    ["fichier vide", new Uint8Array()],
    ["page web", HTML],
    ["image SVG", bytes("<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>")],
    ["programme Windows", bytes("MZ", [0x90, 0], new Uint8Array(200))],
    ["archive ZIP", bytes("PK", [3, 4], new Uint8Array(200))],
    ["PDF", bytes("%PDF-1.7")],
    ["vidéo AVI", bytes("RIFF", SIZE, "AVI LIST")],
    ["texte UTF-16", bytes([0xff, 0xfe], "b\0o\0n\0")],
    ["une seule trame MP3 isolée", MP3.slice(0, 417)],
    ["texte qui commence par ID3", bytes("ID3 est le nom d'une étiquette")],
  ])("refusé : %s", (_name, content) => expect(detectFileKind(content)).toBeNull());
});
