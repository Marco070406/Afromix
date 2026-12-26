import { describe, expect, test } from "vitest";
import { DELETE as removeItem } from "@/app/(backend)/api/v1/playlists/[id]/items/route";
import { PATCH as reorder } from "@/app/(backend)/api/v1/playlists/[id]/items/reorder/route";
import { GET as readPlaylist } from "@/app/(backend)/api/v1/playlists/[id]/route";
import { prisma } from "@/lib/prisma";
import type { TestClient } from "../helpers/client";
import { createDj, createListener, createPublishedMix, type TestAccount } from "../helpers/factories";

async function createPlaylist(owner: TestAccount, size: number) {
  const dj = await createDj();
  const playlist = await prisma.playlist.create({ data: { userId: owner.id, title: "Soirée" } });
  const ids: string[] = [];
  for (let position = 0; position < size; position++) {
    const mix = await createPublishedMix(dj);
    ids.push((await prisma.playlistItem.create({ data: { playlistId: playlist.id, mixId: mix.id, position } })).id);
  }
  return { id: playlist.id, ids };
}

const asPositions = (ids: string[]) => ({ items: ids.map((id, position) => ({ id, position })) });

const sendOrder = (client: TestClient, id: string, body: object) => client.call(reorder, { params: { id }, body });

const storedOrder = async (playlistId: string) =>
  prisma.playlistItem.findMany({ where: { playlistId }, orderBy: { position: "asc" }, select: { id: true, position: true } });

describe("ordre d'une playlist", () => {
  test("le nouvel ordre est gardé après relecture", async () => {
    const owner = await createListener();
    const { id, ids } = await createPlaylist(owner, 4);
    const readIds = async () => (await owner.client.call(readPlaylist, { params: { id } })).data.items.map((item: { id: string }) => item.id);
    expect(await readIds()).toEqual(ids);

    const swapped = [ids[1], ids[0], ids[2], ids[3]];
    expect((await sendOrder(owner.client, id, asPositions(swapped))).status).toBe(200);
    expect(await readIds()).toEqual(swapped);

    const reversed = [...ids].reverse();
    expect((await sendOrder(owner.client, id, asPositions(reversed))).status).toBe(200);
    expect(await readIds()).toEqual(reversed);
  });

  test("déplacer un seul titre décale les autres", async () => {
    const owner = await createListener();
    const { id, ids } = await createPlaylist(owner, 3);
    expect((await sendOrder(owner.client, id, { items: [{ id: ids[2], position: 0 }] })).status).toBe(200);
    expect(await storedOrder(id)).toEqual([ids[2], ids[0], ids[1]].map((itemId, position) => ({ id: itemId, position })));
  });

  test("retirer le premier titre renumérote les suivants", async () => {
    const owner = await createListener();
    const { id, ids } = await createPlaylist(owner, 5);
    expect((await owner.client.call(removeItem, { params: { id }, query: { itemId: ids[0] } })).status).toBeLessThan(300);
    expect(await storedOrder(id)).toEqual(ids.slice(1).map((itemId, position) => ({ id: itemId, position })));
  });

  test("un autre compte ne peut pas changer l'ordre", async () => {
    const [owner, other] = [await createListener(), await createListener()];
    const { id, ids } = await createPlaylist(owner, 2);
    expect((await sendOrder(other.client, id, asPositions([...ids].reverse()))).status).toBe(404);
    expect((await storedOrder(id)).map((item) => item.id)).toEqual(ids);
  });
});
