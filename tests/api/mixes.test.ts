import fs from "fs";
import path from "path";
import { describe, expect, test } from "vitest";
import { POST as confirmAudio } from "@/app/(backend)/api/v1/mixes/[id]/audio/confirm/route";
import { POST as requestUpload } from "@/app/(backend)/api/v1/mixes/[id]/audio/route";
import { POST as play } from "@/app/(backend)/api/v1/mixes/[id]/play/route";
import { DELETE as deleteMix, GET as getMix, PATCH as updateMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { GET as listMixes, POST as createMix } from "@/app/(backend)/api/v1/mixes/route";
import { PUT as uploadFile } from "@/app/(backend)/api/v1/upload/local/route";
import { mixTags } from "@/app/(frontend)/components/upload/mix-tags";
import { SUB_GENRES } from "@/app/(frontend)/lib/utils";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj, createListener, createPublishedMix, type TestDj } from "../helpers/factories";

const AUDIO = new Uint8Array([1, 2, 3, 4]);
const uploadedFile = (key: string) => path.join(process.cwd(), "public", "uploads", key);

async function createDraft(dj: TestDj, extra: Record<string, unknown> = {}) {
  const result = await dj.client.call(createMix, { body: { title: "Nuit à Lomé", genre: "AFROBEATS", ...extra } });
  expect(result.status).toBe(201);
  return result.data as { id: string; slug: string };
}

/** Les trois étapes faites par la page d'envoi : demande, envoi du fichier, confirmation. */
async function sendAudio(dj: TestDj, id: string): Promise<string> {
  const upload = await dj.client.call(requestUpload, { params: { id }, body: { contentType: "audio/mpeg" } });
  expect(upload.status).toBe(201);
  const { key } = upload.data;
  const sent = await dj.client.call(uploadFile, { query: { key }, body: AUDIO, headers: { "content-type": "audio/mpeg" } });
  expect(sent.status).toBe(200);
  expect((await dj.client.call(confirmAudio, { params: { id }, body: { key, durationSec: 60 } })).status).toBe(200);
  return key;
}

const publish = (dj: TestDj, id: string) => dj.client.call(updateMix, { params: { id }, body: { status: "PUBLISHED" } });

describe("envoi d'un mix", () => {
  test("un DJ crée, envoie et publie un mix que tout le monde peut écouter", async () => {
    const dj = await createDj();
    const visitor = new TestClient();
    const mix = await createDraft(dj);
    expect((await visitor.call(getMix, { params: { id: mix.slug } })).status).toBe(404);

    const key = await sendAudio(dj, mix.id);
    expect((await publish(dj, mix.id)).status).toBe(200);

    const seen = await visitor.call(getMix, { params: { id: mix.slug } });
    expect(seen.data).toMatchObject({ title: "Nuit à Lomé", status: "PUBLISHED", audioUrl: `/uploads/${key}` });
    const list = await visitor.call(listMixes);
    expect(list.data.map((m: { id: string }) => m.id)).toContain(mix.id);
  });

  test("le sous-genre choisi à l'envoi permet de retrouver le mix dans Explorer", async () => {
    const dj = await createDj();
    const mix = await createDraft(dj, { genre: "KIZOMBA", tags: mixTags("Urban Kiz", "club, urban kiz") });
    await sendAudio(dj, mix.id);
    expect((await publish(dj, mix.id)).data.tags).toEqual(["Urban Kiz", "club"]);

    const found = async (subGenre: string) =>
      (await new TestClient().call(listMixes, { query: { genre: "KIZOMBA", subGenre } })).data.map((m: { id: string }) => m.id);
    expect(await found("Urban Kiz")).toEqual([mix.id]);
    expect(await found("Semba")).toEqual([]);
  });

  test("tous les sous-genres proposés sont acceptés comme mots-clés", async () => {
    const dj = await createDj();
    for (const [genre, names] of Object.entries(SUB_GENRES)) {
      for (const name of names) await createDraft(dj, { genre, tags: mixTags(name, "") });
    }
  });

  test("un mix sans audio ne peut pas être publié", async () => {
    const dj = await createDj();
    const mix = await createDraft(dj);
    expect((await publish(dj, mix.id)).status).toBe(400);
  });

  test("un auditeur et un visiteur ne peuvent pas créer de mix", async () => {
    const listener = await createListener();
    expect((await listener.client.call(createMix, { body: { title: "Essai" } })).status).toBe(403);
    expect((await new TestClient().call(createMix, { body: { title: "Essai" } })).status).toBe(401);
  });

  test("seuls les fichiers audio sont acceptés", async () => {
    const dj = await createDj();
    const mix = await createDraft(dj);
    const result = await dj.client.call(requestUpload, { params: { id: mix.id }, body: { contentType: "text/html" } });
    expect(result.status).toBe(400);
  });
});

describe("propriété d'un mix", () => {
  test("un DJ ne peut ni modifier, ni remplacer, ni supprimer le mix d'un autre", async () => {
    const [owner, other] = [await createDj(), await createDj()];
    const mix = await createPublishedMix(owner);
    const params = { id: mix.id };
    expect((await other.client.call(updateMix, { params, body: { title: "Volé" } })).status).toBe(404);
    expect((await other.client.call(requestUpload, { params, body: { contentType: "audio/mpeg" } })).status).toBe(403);
    expect((await other.client.call(deleteMix, { params })).status).toBe(404);
    expect((await prisma.mix.findUnique({ where: { id: mix.id } }))?.title).toBe(mix.title);
  });

  test("supprimer son mix efface aussi le fichier audio", async () => {
    const dj = await createDj();
    const mix = await createDraft(dj);
    const key = await sendAudio(dj, mix.id);
    expect(fs.existsSync(uploadedFile(key))).toBe(true);
    // 204 : réponse sans contenu
    expect((await dj.client.call(deleteMix, { params: { id: mix.id } })).status).toBe(204);
    expect(fs.existsSync(uploadedFile(key))).toBe(false);
  });

  test("un DJ ne peut pas faire supprimer l'audio d'un autre en l'attachant à son mix", async () => {
    const [victim, attacker] = [await createDj(), await createDj()];
    const key = await sendAudio(victim, (await createDraft(victim)).id);

    const viaCreate = await createDraft(attacker, { audioKey: key });
    await attacker.client.call(deleteMix, { params: { id: viaCreate.id } });
    expect(fs.existsSync(uploadedFile(key))).toBe(true);

    const viaUpdate = await createDraft(attacker);
    await attacker.client.call(updateMix, { params: { id: viaUpdate.id }, body: { audioKey: key } });
    await attacker.client.call(deleteMix, { params: { id: viaUpdate.id } });
    expect(fs.existsSync(uploadedFile(key))).toBe(true);

    const viaConfirm = await createDraft(attacker);
    await attacker.client.call(confirmAudio, { params: { id: viaConfirm.id }, body: { key } });
    await attacker.client.call(deleteMix, { params: { id: viaConfirm.id } });
    expect(fs.existsSync(uploadedFile(key))).toBe(true);
  });
});

describe("fichiers partagés", () => {
  test("supprimer son mix n'efface pas la pochette d'un autre, même avec une adresse déguisée", async () => {
    const [victim, attacker] = [await createDj(), await createDj()];
    const key = `covers/2026/01/${"c".repeat(32)}.png`;
    fs.mkdirSync(path.dirname(uploadedFile(key)), { recursive: true });
    fs.writeFileSync(uploadedFile(key), "x");
    const coverUrl = `/uploads/${key}`;
    await prisma.mix.update({ where: { id: (await createPublishedMix(victim)).id }, data: { coverUrl } });

    for (const url of [coverUrl, coverUrl.replace("/2026/", "/./2026/")]) {
      const mix = await createPublishedMix(attacker);
      await prisma.mix.update({ where: { id: mix.id }, data: { coverUrl: url } });
      await attacker.client.call(deleteMix, { params: { id: mix.id } });
      expect(fs.existsSync(uploadedFile(key))).toBe(true);
    }
  });
});

describe("écoute", () => {
  test("une écoute est comptée une seule fois par personne", async () => {
    const mix = await createPublishedMix(await createDj());
    const params = { id: mix.id };
    const [first, second] = [new TestClient(), new TestClient()];
    expect((await first.call(play, { params })).data).toEqual({ played: true });
    expect((await first.call(play, { params })).data).toEqual({ played: false });
    expect((await second.call(play, { params })).data).toEqual({ played: true });
    expect((await prisma.mix.findUnique({ where: { id: mix.id } }))?.playCount).toBe(2);
    expect(await prisma.streamEvent.count({ where: { mixId: mix.id } })).toBe(2);
  });

  test("un brouillon ne peut pas être écouté", async () => {
    const mix = await createDraft(await createDj());
    expect((await new TestClient().call(play, { params: { id: mix.id } })).status).toBe(404);
  });
});
