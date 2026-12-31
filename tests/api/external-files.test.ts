import { describe, expect, test } from "vitest";
import { PATCH as updateAlbum } from "@/app/(backend)/api/v1/albums/[id]/route";
import { POST as createAlbum } from "@/app/(backend)/api/v1/albums/route";
import { PATCH as updateArtist } from "@/app/(backend)/api/v1/artists/[slug]/route";
import { PATCH as updateMe } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as createEvent } from "@/app/(backend)/api/v1/events/route";
import { PATCH as updateMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { POST as createMix } from "@/app/(backend)/api/v1/mixes/route";
import { PATCH as updatePlaylist } from "@/app/(backend)/api/v1/playlists/[id]/route";
import { POST as createPlaylist } from "@/app/(backend)/api/v1/playlists/route";
import { PATCH as updateTrack } from "@/app/(backend)/api/v1/tracks/[id]/route";
import { POST as createTrack } from "@/app/(backend)/api/v1/tracks/route";
import { prisma } from "@/lib/prisma";
import { generateKey } from "@/lib/storage";
import { createDj } from "../helpers/factories";
import { PNG, storeFile } from "../helpers/files";

// Un site quelconque, un hébergeur d'images connu, et le stockage Vercel d'un autre projet
const OUTSIDE = [
  "https://pirate.test/fichier.jpg",
  "https://images.unsplash.com/photo-1",
  `https://autreprojet.public.blob.vercel-storage.com/covers/2026/01/${"a".repeat(32)}.jpg`,
];
const FILE_FIELDS = { audioKey: "mixes/pirate.mp3", audioUrl: "https://pirate.test/son.mp3", coverUrl: OUTSIDE[0] };
const NO_FILE = { audioKey: null, audioUrl: null, coverUrl: null };

describe("adresses de fichiers externes", () => {
  test("mix : ni l'audio ni la pochette ne se donnent par adresse", async () => {
    const dj = await createDj();
    const { data } = await dj.client.call(createMix, { body: { title: "Nuit Afro", ...FILE_FIELDS } });
    expect(await prisma.mix.findUnique({ where: { id: data.id } })).toMatchObject(NO_FILE);
    await dj.client.call(updateMix, { params: { id: data.id }, body: { title: "Nuit Afro 2", ...FILE_FIELDS } });
    expect(await prisma.mix.findUnique({ where: { id: data.id } })).toMatchObject({ title: "Nuit Afro 2", ...NO_FILE });
  });

  test("morceau : ni l'audio ni la pochette ne se donnent par adresse", async () => {
    const dj = await createDj();
    const { data } = await dj.client.call(createTrack, { body: { title: "Piste", ...FILE_FIELDS } });
    expect(await prisma.track.findUnique({ where: { id: data.id } })).toMatchObject(NO_FILE);
    await dj.client.call(updateTrack, { params: { id: data.id }, body: { title: "Piste 2", ...FILE_FIELDS } });
    expect(await prisma.track.findUnique({ where: { id: data.id } })).toMatchObject({ title: "Piste 2", ...NO_FILE });
  });

  test.each(OUTSIDE)("image refusée partout : %s", async (url) => {
    const dj = await createDj();
    const album = await dj.client.call(createAlbum, { body: { title: "Album" } });
    const playlist = await dj.client.call(createPlaylist, { body: { title: "Soirée" } });
    expect([album.status, playlist.status]).toEqual([201, 201]);

    const answers = [
      await dj.client.call(createAlbum, { body: { title: "Album", coverUrl: url } }),
      await dj.client.call(updateAlbum, { params: { id: album.data.id }, body: { coverUrl: url } }),
      await dj.client.call(createPlaylist, { body: { title: "Soirée", coverUrl: url } }),
      await dj.client.call(updatePlaylist, { params: { id: playlist.data.id }, body: { coverUrl: url } }),
      await dj.client.call(createEvent, { body: { title: "Nuit", startAt: "2030-01-01T20:00:00.000Z", coverUrl: url } }),
      await dj.client.call(updateMe, { body: { avatarUrl: url } }),
      await dj.client.call(updateArtist, { params: { slug: dj.slug }, body: { avatarUrl: url } }),
      await dj.client.call(updateArtist, { params: { slug: dj.slug }, body: { bannerUrl: url } }),
    ];
    expect(answers.map(({ status }) => status)).toEqual(answers.map(() => 400));
  });

  test("une image envoyée sur AfroMix reste acceptée pour un album et une playlist", async () => {
    const dj = await createDj();
    const key = generateKey("covers", "image/png", true);
    storeFile(key, PNG);
    const coverUrl = `/uploads/${key}`;
    expect((await dj.client.call(createAlbum, { body: { title: "Album", coverUrl } })).status).toBe(201);
    expect((await dj.client.call(createPlaylist, { body: { title: "Soirée", coverUrl } })).status).toBe(201);
  });

  test("un profil dont la photo est déjà externe reste modifiable", async () => {
    const dj = await createDj();
    await prisma.artistProfile.update({ where: { id: dj.artistId }, data: { avatarUrl: OUTSIDE[1] } });
    expect((await dj.client.call(updateArtist, { params: { slug: dj.slug }, body: { bio: "DJ à Lomé" } })).status).toBe(200);
    expect((await prisma.artistProfile.findUnique({ where: { id: dj.artistId } }))?.avatarUrl).toBe(OUTSIDE[1]);
  });
});
