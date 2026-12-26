import { describe, expect, test } from "vitest";
import { GET as listAlbums } from "@/app/(backend)/api/v1/albums/route";
import { POST as like } from "@/app/(backend)/api/v1/likes/route";
import { GET as getMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { GET as listMixes } from "@/app/(backend)/api/v1/mixes/route";
import { POST as addItem } from "@/app/(backend)/api/v1/playlists/[id]/items/route";
import { GET as readPlaylist } from "@/app/(backend)/api/v1/playlists/[id]/route";
import { GET as listTracks } from "@/app/(backend)/api/v1/tracks/route";
import { GET as listLikes } from "@/app/(backend)/api/v1/users/[id]/likes/route";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj, createListener, createPublishedMix } from "../helpers/factories";

const HIDDEN = ["DRAFT", "PROCESSING", "UNLISTED", "REMOVED"] as const;

const ids = (items: { id: string }[]) => items.map((item) => item.id);
const unpublish = (id: string) => prisma.mix.update({ where: { id }, data: { status: "DRAFT" } });

describe("contenus non publiés", () => {
  test("les listes publiques ne les montrent jamais, quel que soit le statut demandé", async () => {
    const [dj, other] = [await createDj(), await createDj()];
    const hidden: string[] = [];
    for (const status of HIDDEN) {
      const data = { artistId: dj.artistId, title: `Secret ${status}`, status };
      hidden.push(
        (await prisma.mix.create({ data: { ...data, slug: `secret-mix-${status}` } })).id,
        (await prisma.track.create({ data: { ...data, slug: `secret-track-${status}` } })).id,
        (await prisma.album.create({ data: { ...data, slug: `secret-album-${status}` } })).id
      );
    }

    for (const client of [new TestClient(), other.client]) {
      for (const status of HIDDEN) {
        for (const route of [listMixes, listTracks, listAlbums]) {
          const result = await client.call(route, { query: { status, artistId: dj.artistId } });
          expect(ids(result.data).filter((id) => hidden.includes(id))).toEqual([]);
        }
      }
    }
  });

  test("un DJ ouvre toujours son brouillon, les autres non", async () => {
    const [dj, other] = [await createDj(), await createDj()];
    const mix = await createPublishedMix(dj);
    await unpublish(mix.id);
    const params = { id: mix.slug };
    expect((await dj.client.call(getMix, { params })).status).toBe(200);
    expect((await other.client.call(getMix, { params })).status).toBe(404);
    expect((await new TestClient().call(getMix, { params })).status).toBe(404);
  });

  test("un mix dépublié disparaît des playlists et des favoris, puis revient", async () => {
    const [dj, listener] = [await createDj(), await createListener()];
    const [kept, withdrawn] = [await createPublishedMix(dj), await createPublishedMix(dj)];
    const playlist = await prisma.playlist.create({ data: { userId: listener.id, title: "Soirée", isPublic: true } });
    for (const mix of [kept, withdrawn]) {
      expect((await listener.client.call(addItem, { params: { id: playlist.id }, body: { mixId: mix.id } })).status).toBe(201);
      expect((await listener.client.call(like, { body: { targetType: "MIX", targetId: mix.id } })).status).toBeLessThan(300);
    }
    const inPlaylist = async () => {
      const { data } = await new TestClient().call(readPlaylist, { params: { id: playlist.id } });
      expect(data.itemCount).toBe(data.items.length);
      return ids(data.items.map((item: { mix: { id: string } }) => item.mix));
    };
    const inLikes = async () => {
      const { data } = await listener.client.call(listLikes, { params: { id: listener.id }, query: { type: "all" } });
      return ids(data.map((item: { mix: { id: string } }) => item.mix)).sort();
    };

    await unpublish(withdrawn.id);
    expect(await inPlaylist()).toEqual([kept.id]);
    expect(await inLikes()).toEqual([kept.id]);

    await prisma.mix.update({ where: { id: withdrawn.id }, data: { status: "PUBLISHED" } });
    expect(await inPlaylist()).toEqual([kept.id, withdrawn.id]);
    expect(await inLikes()).toEqual([kept.id, withdrawn.id].sort());
  });

  test("on ne peut ni ajouter ni aimer le brouillon d'un autre", async () => {
    const [dj, listener] = [await createDj(), await createListener()];
    const mix = await createPublishedMix(dj);
    await unpublish(mix.id);
    const playlist = await prisma.playlist.create({ data: { userId: listener.id, title: "Soirée" } });
    const added = await listener.client.call(addItem, { params: { id: playlist.id }, body: { mixId: mix.id } });
    expect(added.status).toBe(404);
    expect((await listener.client.call(like, { body: { targetType: "MIX", targetId: mix.id } })).status).toBe(404);
  });
});
