import fs from "fs";
import path from "path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { PATCH as moderate } from "@/app/(backend)/api/v1/admin/content/[type]/[id]/route";
import { PATCH as updateMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { PATCH as updateTrack } from "@/app/(backend)/api/v1/tracks/[id]/route";
import { prisma } from "@/lib/prisma";
import { generateKey } from "@/lib/storage";
import { createAdmin, createDj, type TestDj } from "../helpers/factories";

const uploads = () => path.join(process.cwd(), "public");
const fileAt = (url: string) => path.join(uploads(), url);
const isOnline = (url: string | null) => !!url && fs.existsSync(fileAt(url));

let sequence = 0;

/** Contenu publié avec un vrai fichier : son adresse a pu être copiée par n'importe quel visiteur. */
async function published(type: "mix" | "track", dj: TestDj, url?: string) {
  const audioKey = generateKey(type === "mix" ? "mixes" : "tracks", "audio/mpeg", true);
  const audioUrl = url ?? `/uploads/${audioKey}`;
  if (!url) {
    fs.mkdirSync(path.dirname(fileAt(audioUrl)), { recursive: true });
    fs.writeFileSync(fileAt(audioUrl), "son");
  }
  const slug = `cache-${++sequence}`;
  const data = { artistId: dj.artistId, title: slug, slug, status: "PUBLISHED" as const, publishedAt: new Date(), audioKey, audioUrl };
  const { id } = type === "mix" ? await prisma.mix.create({ data }) : await prisma.track.create({ data });
  return { id, audioUrl };
}

const mixAudio = (id: string) => prisma.mix.findUniqueOrThrow({ where: { id }, select: { audioUrl: true, audioKey: true, status: true } });

afterEach(() => vi.restoreAllMocks());

describe("fichier audio d'un contenu qui n'est plus public", () => {
  test("dépublier un mix efface l'ancienne adresse et garde le son pour le DJ", async () => {
    const dj = await createDj();
    const { id, audioUrl } = await published("mix", dj);
    const result = await dj.client.call(updateMix, { params: { id }, body: { status: "DRAFT" } });

    expect(result.status).toBe(200);
    const saved = await mixAudio(id);
    expect(saved.audioUrl).not.toBe(audioUrl);
    expect(result.data.audioUrl).toBe(saved.audioUrl);
    expect(saved.audioUrl).toBe(`/uploads/${saved.audioKey}`);
    expect(isOnline(audioUrl)).toBe(false);
    expect(fs.readFileSync(fileAt(saved.audioUrl!), "utf8")).toBe("son");
  });

  test("dépublier un morceau efface aussi l'ancienne adresse", async () => {
    const dj = await createDj();
    const { id, audioUrl } = await published("track", dj);
    expect((await dj.client.call(updateTrack, { params: { id }, body: { status: "DRAFT" } })).status).toBe(200);
    const saved = await prisma.track.findUniqueOrThrow({ where: { id } });
    expect(isOnline(audioUrl)).toBe(false);
    expect(isOnline(saved.audioUrl)).toBe(true);
  });

  test.each(["mix", "track"] as const)("un retrait par la modération coupe l'ancienne adresse (%s)", async (type) => {
    const [dj, admin] = [await createDj(), await createAdmin()];
    const { id, audioUrl } = await published(type, dj);
    const result = await admin.client.call(moderate, { params: { type, id }, body: { status: "REMOVED" } });
    expect(result.status).toBe(200);
    expect(isOnline(audioUrl)).toBe(false);
  });

  test("modifier ou republier ne change pas l'adresse", async () => {
    const dj = await createDj();
    const { id, audioUrl } = await published("mix", dj);
    await dj.client.call(updateMix, { params: { id }, body: { title: "Nouveau titre", status: "PUBLISHED" } });
    expect((await mixAudio(id)).audioUrl).toBe(audioUrl);

    await dj.client.call(updateMix, { params: { id }, body: { status: "DRAFT" } });
    const hidden = (await mixAudio(id)).audioUrl;
    await dj.client.call(updateMix, { params: { id }, body: { status: "PUBLISHED" } });
    expect((await mixAudio(id)).audioUrl).toBe(hidden);
  });

  test("un fichier encore utilisé par un autre contenu publié reste en ligne", async () => {
    const dj = await createDj();
    const { id, audioUrl } = await published("mix", dj);
    await published("track", dj, audioUrl);
    await dj.client.call(updateMix, { params: { id }, body: { status: "DRAFT" } });
    expect((await mixAudio(id)).audioUrl).not.toBe(audioUrl);
    expect(isOnline(audioUrl)).toBe(true);
  });

  test("une adresse externe n'est jamais touchée", async () => {
    const dj = await createDj();
    const external = "https://example.test/mix.mp3";
    const { id } = await published("mix", dj, external);
    await dj.client.call(updateMix, { params: { id }, body: { status: "DRAFT" } });
    expect(await mixAudio(id)).toMatchObject({ audioUrl: external, status: "DRAFT" });
  });

  test("si la copie échoue, le contenu est quand même retiré et l'erreur est signalée", async () => {
    const [dj, admin] = [await createDj(), await createAdmin()];
    const { id, audioUrl } = await published("mix", dj);
    fs.rmSync(fileAt(audioUrl));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await admin.client.call(moderate, { params: { type: "mix", id }, body: { status: "REMOVED" } });
    expect(result.status).toBe(200);
    expect(await mixAudio(id)).toMatchObject({ audioUrl, status: "REMOVED" });
    expect(logged).toHaveBeenCalled();
  });

  test("si l'enregistrement échoue, la copie est supprimée et l'original reste", async () => {
    const dj = await createDj();
    const { id, audioUrl } = await published("mix", dj);
    const folder = path.dirname(fileAt(audioUrl));
    const before = fs.readdirSync(folder).sort();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(prisma.mix, "update").mockRejectedValueOnce(new Error("base indisponible"));
    expect((await dj.client.call(updateMix, { params: { id }, body: { status: "DRAFT" } })).status).toBe(500);
    expect(fs.readdirSync(folder).sort()).toEqual(before);
  });
});
