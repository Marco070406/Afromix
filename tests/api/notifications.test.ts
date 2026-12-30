import { beforeEach, describe, expect, test } from "vitest";
import { POST as comment } from "@/app/(backend)/api/v1/mixes/[id]/comments/route";
import { GET as getPreferences, PATCH as setPreferences } from "@/app/(backend)/api/v1/notifications/preferences/route";
import { prisma } from "@/lib/prisma";
import { notifyFollowersNewEvent, notifyFollowersNewMix } from "@/services/notifications";
import { TestClient } from "../helpers/client";
import { createDj, createListener, createPublishedMix, type TestAccount, type TestDj } from "../helpers/factories";

const received = (userId: string) => prisma.notification.findMany({ where: { userId } });

describe("préférences de notification", () => {
  let dj: TestDj;
  let listener: TestAccount;

  beforeEach(async () => {
    [dj, listener] = [await createDj(), await createListener()];
    await prisma.follow.create({ data: { followerId: listener.id, followingId: dj.id } });
  });

  test("un choix est gardé, sans toucher aux autres", async () => {
    expect((await listener.client.call(getPreferences)).data).toEqual({ notifyMixes: true, notifyEvents: true, notifyComments: true });
    expect((await listener.client.call(setPreferences, { body: { notifyEvents: false } })).status).toBe(200);
    expect((await listener.client.call(getPreferences)).data).toEqual({ notifyMixes: true, notifyEvents: false, notifyComments: true });
  });

  test("un visiteur ou un champ inconnu est refusé", async () => {
    expect((await new TestClient().call(getPreferences)).status).toBe(401);
    expect((await new TestClient().call(setPreferences, { body: {} })).status).toBe(401);
    expect((await listener.client.call(setPreferences, { body: { role: "ADMIN" } })).status).toBe(400);
  });

  test("les annonces suivent le choix de chaque abonné", async () => {
    await listener.client.call(setPreferences, { body: { notifyMixes: false } });
    await notifyFollowersNewMix(dj.id, "DJ", null, "Mix", "mix");
    expect(await received(listener.id)).toHaveLength(0);
    await notifyFollowersNewEvent(dj.id, "DJ", null, "Soirée");
    expect(await received(listener.id)).toHaveLength(1);

    await listener.client.call(setPreferences, { body: { notifyEvents: false } });
    await notifyFollowersNewEvent(dj.id, "DJ", null, "Autre soirée");
    expect(await received(listener.id)).toHaveLength(1);
  });

  test("un commentaire prévient le DJ, une réponse prévient l'auteur d'origine", async () => {
    const mix = await createPublishedMix(dj);
    const post = (account: TestAccount, body: object) => account.client.call(comment, { params: { id: mix.id }, body });

    const first = await post(listener, { content: "Super set" });
    expect(first.status).toBe(201);
    expect(await received(dj.id)).toMatchObject([{ type: "NEW_COMMENT", body: "Super set", linkUrl: `/mixes/${mix.slug}` }]);

    await post(dj, { content: "Merci", parentId: first.data.id });
    expect(await received(listener.id)).toMatchObject([{ type: "NEW_COMMENT", body: "Merci" }]);

    await post(dj, { content: "Mon propre mix" });
    expect(await received(dj.id)).toHaveLength(1);

    await dj.client.call(setPreferences, { body: { notifyComments: false } });
    await post(listener, { content: "Encore" });
    expect(await received(dj.id)).toHaveLength(1);
  });

  test("une réponse à un commentaire d'un autre mix est refusée", async () => {
    const [a, b] = [await createPublishedMix(dj), await createPublishedMix(dj)];
    const parent = await listener.client.call(comment, { params: { id: a.id }, body: { content: "ici" } });
    const reply = await listener.client.call(comment, { params: { id: b.id }, body: { content: "ailleurs", parentId: parent.data.id } });
    expect(reply.status).toBe(404);
  });
});
