import { describe, expect, test } from "vitest";
import { DELETE as remove, GET as getMix, PATCH as update } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { GET as mine } from "@/app/(backend)/api/v1/mixes/mine/route";
import { GET as list, POST as create } from "@/app/(backend)/api/v1/mixes/route";
import { detailsFromMix, mixTags } from "@/app/(frontend)/components/upload/mix-tags";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj, createListener, createPublishedMix } from "../helpers/factories";

describe("mes mixes", () => {
  test("un DJ voit ses mixes et ses brouillons, jamais ceux d'un autre", async () => {
    const [dj, other] = [await createDj(), await createDj()];
    const published = await createPublishedMix(dj);
    await createPublishedMix(other);
    const draft = await dj.client.call(create, { body: { title: "Brouillon" } });

    const { data } = await dj.client.call(mine);
    expect(data).toMatchObject([
      { id: draft.data.id, status: "DRAFT", hasAudio: false },
      { id: published.id, status: "PUBLISHED", hasAudio: true },
    ]);
    expect((await new TestClient().call(mine)).status).toBe(401);
    expect((await (await createListener()).client.call(mine)).status).toBe(403);
  });

  test("un mix publié modifié change aussitôt pour le public", async () => {
    const dj = await createDj();
    const mix = await createPublishedMix(dj);
    const visitor = new TestClient();
    const seen = async () => (await visitor.call(getMix, { params: { id: mix.slug } })).data;
    const listed = async () => (await visitor.call(list, { query: { artistId: dj.artistId } })).data[0]?.title;
    expect((await seen()).title).toBe(mix.title);
    expect(await listed()).toBe(mix.title);

    await dj.client.call(update, { params: { id: mix.id }, body: { title: "Nouveau titre", description: "" } });
    expect(await seen()).toMatchObject({ title: "Nouveau titre", status: "PUBLISHED" });
    expect(await listed()).toBe("Nouveau titre");
  });

  test("un DJ supprime son mix, pas celui d'un autre", async () => {
    const [dj, other] = [await createDj(), await createDj()];
    const mix = await createPublishedMix(dj);
    expect((await other.client.call(remove, { params: { id: mix.id } })).status).toBe(404);
    expect(await prisma.mix.count({ where: { id: mix.id } })).toBe(1);

    expect((await dj.client.call(remove, { params: { id: mix.id } })).status).toBe(204);
    expect((await new TestClient().call(getMix, { params: { id: mix.slug } })).status).toBe(404);
    expect((await new TestClient().call(list, { query: { artistId: dj.artistId } })).data).toEqual([]);
  });

  test("rouvrir puis enregistrer un mix garde ses mots-clés", () => {
    const base = { title: "x", description: null, mixType: "DJ_MIX" };
    for (const [genre, tags] of [["KIZOMBA", ["Urban Kiz", "club"]], ["KIZOMBA", ["club", "live"]], ["SOCA", []]] as const) {
      const details = detailsFromMix({ ...base, genre, tags: [...tags] });
      expect(mixTags(details.subGenre, details.tags)).toEqual(tags);
    }
  });
});
