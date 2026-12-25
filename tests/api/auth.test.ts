import { describe, expect, test, vi } from "vitest";
import { POST as login } from "@/app/(backend)/api/v1/auth/login/route";
import { POST as logout } from "@/app/(backend)/api/v1/auth/logout/route";
import { GET as me } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as refresh } from "@/app/(backend)/api/v1/auth/refresh/route";
import { POST as register } from "@/app/(backend)/api/v1/auth/register/route";
import { POST as verifyEmail } from "@/app/(backend)/api/v1/auth/verify-email/route";
import { sendVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createListener, PASSWORD } from "../helpers/factories";

const signUp = (client: TestClient, email: string, role = "USER") =>
  client.call(register, { body: { email, password: PASSWORD, displayName: "Awa", role } });

const lastCode = () => vi.mocked(sendVerificationEmail).mock.lastCall![2];

describe("inscription", () => {
  test("le code reçu par e-mail confirme l'adresse et ouvre la session", async () => {
    const client = new TestClient();
    const email = "awa@example.test";

    const created = await signUp(client, email);
    expect(created.status).toBe(201);
    expect((await client.call(me)).data).toBeNull();
    expect((await client.call(login, { body: { email, password: PASSWORD } })).status).toBe(403);

    const verified = await client.call(verifyEmail, { body: { email, code: lastCode() } });
    expect(verified.status).toBe(200);
    expect((await client.call(me)).data).toMatchObject({ email, role: "USER", emailVerified: true });
  });

  test("un mauvais code est refusé, et le bon ne marche plus après 5 erreurs", async () => {
    const client = new TestClient();
    const email = "essais@example.test";
    await signUp(client, email);
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";

    for (let i = 0; i < 5; i++) {
      expect((await client.call(verifyEmail, { body: { email, code: wrong } })).status).toBe(400);
    }
    expect((await client.call(verifyEmail, { body: { email, code } })).status).toBe(400);
  });

  test("une adresse déjà utilisée est refusée, même avec des majuscules", async () => {
    await signUp(new TestClient(), "double@example.test");
    expect((await signUp(new TestClient(), "Double@Example.test")).status).toBe(409);
  });

  test("personne ne peut s'inscrire comme administrateur", async () => {
    expect((await signUp(new TestClient(), "pirate@example.test", "ADMIN")).status).toBe(400);
  });

  test("un DJ obtient sa page dès l'inscription", async () => {
    await signUp(new TestClient(), "dj@example.test", "ARTIST");
    const user = await prisma.user.findUnique({ where: { email: "dj@example.test" }, include: { artistProfile: true } });
    expect(user?.artistProfile?.stageName).toBe("Awa");
  });
});

describe("connexion", () => {
  test("un mauvais mot de passe et une adresse inconnue donnent la même réponse", async () => {
    const { email } = await createListener();
    const client = new TestClient();
    const wrong = await client.call(login, { body: { email, password: "Mauvais123" } });
    const unknown = await client.call(login, { body: { email: "inconnu@example.test", password: "Mauvais123" } });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.error).toBe(unknown.error);
  });

  test("les essais sont limités à 10 par minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T12:00:00Z") });
    try {
      const client = new TestClient();
      const attempt = () => client.call(login, { body: { email: "robot@example.test", password: "x" } });
      for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
      expect((await attempt()).status).toBe(429);
    } finally {
      vi.useRealTimers();
    }
  });

  test("la session se renouvelle, puis se ferme à la déconnexion", async () => {
    const { client, id } = await createListener();
    client.jar.delete("afromix_access");
    expect((await client.call(me)).status).toBe(401);
    expect((await client.call(refresh)).status).toBe(200);
    expect((await client.call(me)).data.id).toBe(id);

    await client.call(logout);
    expect((await client.call(me)).data).toBeNull();
  });

  test("le jeton de renouvellement ne donne pas accès au compte", async () => {
    const { client } = await createListener();
    client.jar.set("afromix_access", client.jar.get("afromix_refresh")!.value);
    expect((await client.call(me)).status).toBe(401);
  });

  test("un compte suspendu perd sa session et ne peut plus se connecter", async () => {
    const { client, id, email } = await createListener();
    await prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
    expect((await client.call(me)).status).toBe(401);
    expect((await client.call(refresh)).status).toBe(401);
    expect((await new TestClient().call(login, { body: { email, password: PASSWORD } })).status).toBe(403);
  });
});
