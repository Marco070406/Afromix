import fs from "fs";
import path from "path";
import { beforeEach, describe, expect, test } from "vitest";
import { DELETE as deleteAccount } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as follow } from "@/app/(backend)/api/v1/follows/route";
import { POST as like } from "@/app/(backend)/api/v1/likes/route";
import { prisma } from "@/lib/prisma";
import { createAdmin, createDj, createListener, createPublishedMix, PASSWORD, type TestAccount, type TestDj } from "../helpers/factories";

const remove = (account: TestAccount, password = PASSWORD) => account.client.call(deleteAccount, { body: { password } });
const exists = async (id: string) => (await prisma.user.count({ where: { id } })) === 1;

function saveFile(name: string): string {
  const file = path.join(process.cwd(), "public", "uploads", name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "x");
  return `/uploads/${name}`;
}
const fileExists = (url: string) => fs.existsSync(path.join(process.cwd(), "public", url));

describe("suppression du compte", () => {
  let leaving: TestDj;
  let staying: TestDj;

  beforeEach(async () => {
    [leaving, staying] = [await createDj(), await createDj()];
  });

  test("efface le compte, ses mixes et la session, sans toucher aux autres", async () => {
    const [own, other] = [await createPublishedMix(leaving), await createPublishedMix(staying)];
    await prisma.comment.create({ data: { userId: leaving.id, mixId: own.id, content: "à moi" } });

    expect((await remove(leaving)).status).toBe(200);
    expect(leaving.client.jar.has("afromix_access") || leaving.client.jar.has("afromix_refresh")).toBe(false);
    expect(await exists(leaving.id)).toBe(false);
    expect(await prisma.mix.count({ where: { id: { in: [own.id, other.id] } } })).toBe(1);
    expect(await exists(staying.id)).toBe(true);
  });

  test("corrige les likes et les abonnés des autres", async () => {
    const mix = await createPublishedMix(staying);
    await leaving.client.call(like, { body: { targetType: "MIX", targetId: mix.id } });
    await prisma.follow.create({ data: { followerId: leaving.id, followingId: staying.id } });
    await prisma.artistProfile.update({ where: { id: staying.artistId }, data: { followerCount: 3 } });
    expect((await prisma.mix.findUnique({ where: { id: mix.id } }))?.likeCount).toBe(1);

    await remove(leaving);
    expect((await prisma.mix.findUnique({ where: { id: mix.id } }))?.likeCount).toBe(0);
    expect((await prisma.artistProfile.findUnique({ where: { id: staying.artistId } }))?.followerCount).toBe(2);
  });

  test("supprime ses fichiers, sauf une image encore utilisée ailleurs", async () => {
    const [mine, theirs] = [await createPublishedMix(leaving), await createPublishedMix(staying)];
    const audioUrl = saveFile(`mixes/2026/01/${"a".repeat(32)}.mp3`);
    const shared = saveFile(`covers/2026/01/${"b".repeat(32)}.png`);
    await prisma.mix.update({ where: { id: mine.id }, data: { audioUrl, coverUrl: shared } });
    await prisma.mix.update({ where: { id: theirs.id }, data: { coverUrl: shared } });

    await remove(leaving);
    expect(fileExists(audioUrl)).toBe(false);
    expect(fileExists(shared)).toBe(true);
  });

  test("le DJ garde les réservations acceptées, pas les autres", async () => {
    const organiser = await createListener();
    const base = { artistId: staying.artistId, senderId: organiser.id, senderName: "Kofi", senderEmail: organiser.email, eventType: "CLUB", message: "Bonjour" };
    await prisma.bookingInquiry.createMany({ data: ["PENDING", "DECLINED", "ACCEPTED"].map((status) => ({ ...base, status })) });

    await remove(organiser);
    expect(await prisma.bookingInquiry.findMany({ where: { artistId: staying.artistId }, select: { status: true, senderId: true } })).toEqual([
      { status: "ACCEPTED", senderId: null },
    ]);
  });

  test("refuse un mauvais mot de passe, un administrateur et un compte suspendu", async () => {
    expect((await remove(leaving, "Mauvais123")).status).toBe(403);
    const admin = await createAdmin();
    expect((await remove(admin)).status).toBe(403);
    await prisma.user.update({ where: { id: staying.id }, data: { deletedAt: new Date() } });
    expect((await remove(staying)).status).toBe(401);
    expect(await Promise.all([leaving, admin, staying].map((a) => exists(a.id)))).toEqual([true, true, true]);
  });
});

test("un abonnement augmente le compteur du DJ, un second appel le retire", async () => {
  const [dj, listener] = [await createDj(), await createListener()];
  const followers = async () => (await prisma.artistProfile.findUnique({ where: { id: dj.artistId } }))?.followerCount;
  const body = { artistUserId: dj.id };
  await listener.client.call(follow, { body });
  expect(await followers()).toBe(1);
  await listener.client.call(follow, { body });
  expect(await followers()).toBe(0);
});
