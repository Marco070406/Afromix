import { describe, expect, test } from "vitest";
import { GET as adminUsers } from "@/app/(backend)/api/v1/admin/users/route";
import { POST as login } from "@/app/(backend)/api/v1/auth/login/route";
import { GET as me } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as disable } from "@/app/(backend)/api/v1/auth/mfa/disable/route";
import { POST as enable } from "@/app/(backend)/api/v1/auth/mfa/enable/route";
import { POST as setup } from "@/app/(backend)/api/v1/auth/mfa/setup/route";
import { POST as verify } from "@/app/(backend)/api/v1/auth/mfa/verify/route";
import { POST as refresh } from "@/app/(backend)/api/v1/auth/refresh/route";
import { DELETE as deleteMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { signAccessToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { matchTotp, toBase32, totpAt, totpUri } from "@/services/auth/totp";
import { TestClient } from "../helpers/client";
import { createAdmin, createDj, createListener, createPublishedMix, createUnprotectedAdmin, PASSWORD, type TestAdmin } from "../helpers/factories";
import { totpCode } from "../helpers/totp";

const passwordStep = async (admin: Pick<TestAdmin, "email">) => {
  const client = new TestClient();
  const result = await client.call(login, { body: { email: admin.email, password: PASSWORD } });
  return { client, result };
};
const adminStatus = async (client: TestClient) => (await client.call(adminUsers)).status;

describe("calcul des codes", () => {
  const secret = Buffer.from("12345678901234567890");

  test.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
    [20000000000, "353130"],
  ])("suit les exemples officiels de la norme RFC 6238 (%i s)", (seconds, code) => {
    expect(totpAt(secret, Math.floor(seconds / 30))).toBe(code);
  });

  test("accepte une période d'écart, pas deux", () => {
    const now = 1_111_111_111_000;
    const step = Math.floor(now / 30_000);
    expect(matchTotp(secret, totpAt(secret, step - 1), now)).toBe(step - 1);
    expect(matchTotp(secret, totpAt(secret, step + 1), now)).toBe(step + 1);
    expect(matchTotp(secret, totpAt(secret, step - 2), now)).toBeNull();
    expect(matchTotp(secret, totpAt(secret, step + 2), now)).toBeNull();
    expect(matchTotp(secret, "12345", now)).toBeNull();
  });

  test("écrit la clé au format attendu par les applications", () => {
    expect(toBase32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(totpUri(secret, "a@b.test")).toBe(
      "otpauth://totp/AfroMix:a%40b.test?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=AfroMix"
    );
  });
});

describe("administrateur sans double vérification", () => {
  test("se connecte mais n'a aucun droit d'administration", async () => {
    const { client } = await createUnprotectedAdmin();
    const mix = await createPublishedMix(await createDj());

    expect(await adminStatus(client)).toBe(403);
    expect((await client.call(deleteMix, { params: { id: mix.id } })).status).toBe(403);
    expect(await prisma.mix.count({ where: { id: mix.id } })).toBe(1);
    expect((await client.call(me)).data.twoFactor).toEqual({ enabled: false, verified: false });
  });

  test("un ancien jeton d'administrateur ne suffit plus", async () => {
    const { client, id } = await createUnprotectedAdmin();
    client.jar.set("afromix_access", await signAccessToken({ sub: id, role: "ADMIN" }));
    expect(await adminStatus(client)).toBe(403);
  });

  test("l'activation demande le mot de passe puis un code juste", async () => {
    const { client, id } = await createUnprotectedAdmin();
    expect((await client.call(setup, { body: { password: "Mauvais123" } })).status).toBe(403);

    const prepared = await client.call(setup, { body: { password: PASSWORD } });
    expect(prepared.data.qrCode).toMatch(/^data:image\/png;base64,/);
    expect((await client.call(enable, { body: { code: totpCode(prepared.data.secret, 5) } })).status).toBe(400);
    expect(await adminStatus(client)).toBe(403);

    const enabled = await client.call(enable, { body: { code: totpCode(prepared.data.secret) } });
    expect(new Set(enabled.data.recoveryCodes).size).toBe(8);
    expect(await adminStatus(client)).toBe(200);

    const stored = JSON.stringify(await prisma.twoFactor.findUnique({ where: { userId: id } }));
    expect(stored).not.toContain(prepared.data.secret);
    expect(stored).not.toContain(enabled.data.recoveryCodes[0]);
    expect(await prisma.auditLog.count({ where: { actorId: id, action: "ENABLE_TWO_FACTOR" } })).toBe(1);
  });

  test("un auditeur ne peut pas l'activer", async () => {
    const { client } = await createListener();
    expect((await client.call(setup, { body: { password: PASSWORD } })).status).toBe(403);
    expect((await client.call(me)).data.twoFactor).toBeNull();
  });
});

describe("connexion d'un administrateur protégé", () => {
  test("le mot de passe seul n'ouvre aucune session", async () => {
    const { client, result } = await passwordStep(await createAdmin());
    expect(result.data.twoFactorRequired).toBe(true);
    expect((await client.call(me)).data).toBeNull();
    expect((await client.call(refresh)).status).toBe(401);
    expect(await adminStatus(client)).toBe(401);

    client.jar.set("afromix_access", client.jar.get("afromix_mfa")!.value);
    client.jar.set("afromix_refresh", client.jar.get("afromix_mfa")!.value);
    expect(await adminStatus(client)).toBe(401);
    expect((await client.call(refresh)).status).toBe(401);
  });

  test("le code ouvre l'administration, et ne sert qu'une fois", async () => {
    const admin = await createAdmin();
    const code = totpCode(admin.secret);
    const first = await passwordStep(admin);
    expect((await first.client.call(verify, { body: { code } })).status).toBe(200);
    expect(await adminStatus(first.client)).toBe(200);
    expect(first.client.jar.has("afromix_mfa")).toBe(false);

    const second = await passwordStep(admin);
    expect((await second.client.call(verify, { body: { code } })).status).toBe(400);
  });

  test("deux demandes simultanées avec le même code n'ouvrent qu'une session", async () => {
    const admin = await createAdmin();
    const code = totpCode(admin.secret);
    const [a, b] = await Promise.all([passwordStep(admin), passwordStep(admin)]);
    const results = await Promise.all([a, b].map(({ client }) => client.call(verify, { body: { code } })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  test("les droits survivent au renouvellement de la session", async () => {
    const { client } = await createAdmin();
    client.jar.delete("afromix_access");
    expect((await client.call(refresh)).status).toBe(200);
    expect(await adminStatus(client)).toBe(200);
  });

  test("un code de secours marche une fois, même mal présenté", async () => {
    const admin = await createAdmin();
    const typed = ` ${admin.recoveryCodes[0].toLowerCase().replaceAll("-", " ")} `;
    const first = await passwordStep(admin);
    expect((await first.client.call(verify, { body: { code: typed } })).status).toBe(200);
    const second = await passwordStep(admin);
    expect((await second.client.call(verify, { body: { code: typed } })).status).toBe(400);
    expect((await prisma.twoFactor.findUnique({ where: { userId: admin.id } }))!.recoveryCodes).toHaveLength(7);
    expect(await prisma.auditLog.count({ where: { actorId: admin.id, action: "USE_RECOVERY_CODE" } })).toBe(1);
  });

  test("après 5 erreurs, même le bon code est refusé", async () => {
    const admin = await createAdmin();
    const { client } = await passwordStep(admin);
    const wrong = totpCode(admin.secret, 10);
    for (let i = 0; i < 5; i++) expect((await client.call(verify, { body: { code: wrong } })).status).toBe(400);
    expect((await client.call(verify, { body: { code: totpCode(admin.secret) } })).status).toBe(429);
  });

  test("sans mot de passe préalable, un code juste ne sert à rien", async () => {
    const admin = await createAdmin();
    expect((await new TestClient().call(verify, { body: { code: totpCode(admin.secret) } })).status).toBe(401);
  });

  test("un compte suspendu ne passe pas la seconde étape", async () => {
    const admin = await createAdmin();
    const { client } = await passwordStep(admin);
    await prisma.user.update({ where: { id: admin.id }, data: { deletedAt: new Date() } });
    expect((await client.call(verify, { body: { code: totpCode(admin.secret) } })).status).toBe(401);
  });
});

describe("changement de téléphone", () => {
  test("une clé active ne peut pas être remplacée sans la retirer", async () => {
    const { client } = await createAdmin();
    expect((await client.call(setup, { body: { password: PASSWORD } })).status).toBe(409);
  });

  test("le retrait demande un code et referme l'administration partout", async () => {
    const admin = await createAdmin();
    const other = await passwordStep(admin);
    await other.client.call(verify, { body: { code: admin.recoveryCodes[0] } });

    expect((await admin.client.call(disable, { body: { code: totpCode(admin.secret, 9) } })).status).toBe(400);
    expect((await admin.client.call(disable, { body: { code: totpCode(admin.secret) } })).status).toBe(200);
    expect(await adminStatus(admin.client)).toBe(403);

    expect((await other.client.call(refresh)).status).toBe(200);
    expect(await adminStatus(other.client)).toBe(403);
  });
});
