import fs from "fs";
import { describe, expect, test } from "vitest";
import { POST as confirmAvatar } from "@/app/(backend)/api/v1/artists/[slug]/avatar/confirm/route";
import { POST as confirmBanner } from "@/app/(backend)/api/v1/artists/[slug]/banner/confirm/route";
import { PATCH as updateArtist } from "@/app/(backend)/api/v1/artists/[slug]/route";
import { PATCH as updateMe } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as createEvent } from "@/app/(backend)/api/v1/events/route";
import { POST as confirmMixAudio } from "@/app/(backend)/api/v1/mixes/[id]/audio/confirm/route";
import { POST as confirmMixCover } from "@/app/(backend)/api/v1/mixes/[id]/cover/confirm/route";
import { POST as confirmTrackAudio } from "@/app/(backend)/api/v1/tracks/[id]/audio/confirm/route";
import { POST as confirmTrackCover } from "@/app/(backend)/api/v1/tracks/[id]/cover/confirm/route";
import { prisma } from "@/lib/prisma";
import { generateKey, type StorageFolder } from "@/lib/storage";
import { createDj, createListener, createPublishedMix, type TestDj } from "../helpers/factories";
import { HTML, MP3, PNG, storedPath, storeFile } from "../helpers/files";

function stored(folder: StorageFolder, content: Uint8Array): string {
  const key = generateKey(folder, folder === "mixes" || folder === "tracks" ? "audio/mpeg" : "image/png", true);
  storeFile(key, content);
  return key;
}
const isKept = (key: string) => fs.existsSync(storedPath(key));

const mixParams = async (dj: TestDj) => ({ id: (await createPublishedMix(dj)).id });
const trackParams = async (dj: TestDj) => {
  const slug = `piste-${dj.slug}`;
  return { id: (await prisma.track.create({ data: { artistId: dj.artistId, title: slug, slug } })).id };
};
const artistParams = async (dj: TestDj) => ({ slug: dj.slug });

const CONFIRMATIONS = [
  ["audio d'un mix", confirmMixAudio, mixParams, "mixes", MP3, PNG],
  ["audio d'un morceau", confirmTrackAudio, trackParams, "tracks", MP3, PNG],
  ["pochette d'un mix", confirmMixCover, mixParams, "covers", PNG, MP3],
  ["pochette d'un morceau", confirmTrackCover, trackParams, "covers", PNG, MP3],
  ["photo de DJ", confirmAvatar, artistParams, "avatars", PNG, MP3],
  ["bannière", confirmBanner, artistParams, "banners", PNG, MP3],
] as const;

describe("contenu des fichiers envoyés", () => {
  test.each(CONFIRMATIONS)("%s : seul un vrai fichier est enregistré", async (_name, confirm, paramsFor, folder, good, wrongKind) => {
    const dj = await createDj();
    const params = await paramsFor(dj);

    for (const content of [HTML, wrongKind, new Uint8Array()]) {
      const key = stored(folder, content);
      expect((await dj.client.call(confirm, { params, body: { key } })).status).toBe(422);
      expect(isKept(key)).toBe(false);
    }
    const missing = generateKey(folder, good === MP3 ? "audio/mpeg" : "image/png", true);
    expect((await dj.client.call(confirm, { params, body: { key: missing } })).status).toBe(400);

    const key = stored(folder, good);
    expect((await dj.client.call(confirm, { params, body: { key } })).status).toBe(200);
    expect(isKept(key)).toBe(true);
  });

  test("photo du compte : un faux fichier est refusé et l'ancienne photo reste", async () => {
    const { id, client } = await createListener();
    const good = stored("avatars", PNG);
    expect((await client.call(updateMe, { body: { avatarUrl: `/uploads/${good}` } })).status).toBe(200);

    const fake = stored("avatars", HTML);
    expect((await client.call(updateMe, { body: { avatarUrl: `/uploads/${fake}` } })).status).toBe(422);
    expect((await prisma.profile.findUnique({ where: { userId: id } }))?.avatarUrl).toBe(`/uploads/${good}`);
    expect([isKept(good), isKept(fake)]).toEqual([true, false]);
    expect((await client.call(updateMe, { body: { avatarUrl: null } })).status).toBe(200);
  });

  test("une adresse donnée avant l'envoi du fichier est refusée", async () => {
    const { client } = await createListener();
    const key = generateKey("avatars", "image/png", true);
    expect((await client.call(updateMe, { body: { avatarUrl: `/uploads/${key}` } })).status).toBe(400);
  });

  test("affiche d'événement et profil DJ : un faux fichier est refusé", async () => {
    const dj = await createDj();
    const event = (key: string) => ({ body: { title: "Nuit Afro", startAt: "2030-01-01T20:00:00.000Z", coverUrl: `/uploads/${key}` } });
    expect((await dj.client.call(createEvent, event(stored("events", HTML)))).status).toBe(422);
    expect((await dj.client.call(createEvent, event(stored("events", PNG)))).status).toBe(201);
    const body = { bannerUrl: `/uploads/${stored("banners", HTML)}` };
    expect((await dj.client.call(updateArtist, { params: { slug: dj.slug }, body })).status).toBe(422);
  });
});
