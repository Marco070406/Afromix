import { describe, expect, test, vi } from "vitest";
import { POST as forgotPassword } from "@/app/(backend)/api/v1/auth/forgot-password/route";
import { POST as login } from "@/app/(backend)/api/v1/auth/login/route";
import { GET as me } from "@/app/(backend)/api/v1/auth/me/route";
import { POST as disableMfa } from "@/app/(backend)/api/v1/auth/mfa/disable/route";
import { POST as enableMfa } from "@/app/(backend)/api/v1/auth/mfa/enable/route";
import { POST as setupMfa } from "@/app/(backend)/api/v1/auth/mfa/setup/route";
import { POST as refresh } from "@/app/(backend)/api/v1/auth/refresh/route";
import { POST as resetPassword } from "@/app/(backend)/api/v1/auth/reset-password/route";
import { sendLoginCodeEmail, sendPasswordResetEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createAdmin, createAppAdmin, createListener, PASSWORD } from "../helpers/factories";
import { totpCode } from "../helpers/totp";

const NEW_PASSWORD = "Nouveaumdp2";

async function changePassword(email: string) {
  const browser = new TestClient();
  await browser.call(forgotPassword, { body: { email } });
  const token = vi.mocked(sendPasswordResetEmail).mock.lastCall![2];
  expect((await browser.call(resetPassword, { body: { token, password: NEW_PASSWORD } })).status).toBe(200);
}

describe("changement de mot de passe", () => {
  test("les autres appareils sont déconnectés et ne peuvent pas renouveler leur session", async () => {
    const { client, email } = await createListener();
    await changePassword(email);

    expect((await client.call(me)).status).toBe(401);
    expect((await client.call(refresh)).status).toBe(401);
    // Cookies effacés : l'appareil redevient un simple visiteur
    expect((await client.call(me)).data).toBeNull();
  });

  test("le nouveau mot de passe ouvre une session durable", async () => {
    const { email, id } = await createListener();
    await changePassword(email);

    const client = new TestClient();
    expect((await client.call(login, { body: { email, password: NEW_PASSWORD } })).status).toBe(200);
    client.jar.delete("afromix_access");
    expect((await client.call(refresh)).status).toBe(200);
    expect((await client.call(me)).data.id).toBe(id);
  });

  test("demander un lien sans l'utiliser ne déconnecte personne", async () => {
    const { client, email } = await createListener();
    await new TestClient().call(forgotPassword, { body: { email } });
    expect((await client.call(refresh)).status).toBe(200);
  });

  test("les autres comptes restent connectés", async () => {
    const [changed, other] = [await createListener(), await createListener()];
    await changePassword(changed.email);
    expect((await other.client.call(refresh)).status).toBe(200);
  });

  test("une ancienne session d'administrateur ne peut plus enregistrer d'application", async () => {
    const admin = await createAdmin();
    const { data } = await admin.client.call(setupMfa, { body: { password: PASSWORD } });
    await changePassword(admin.email);

    expect((await admin.client.call(enableMfa, { body: { code: totpCode(data.secret) } })).status).toBe(401);
    expect((await prisma.twoFactor.findUnique({ where: { userId: admin.id } }))?.enabledAt).toBeNull();
  });

  test("une ancienne session d'administrateur ne peut plus retirer l'application", async () => {
    const admin = await createAppAdmin();
    await changePassword(admin.email);
    expect((await admin.client.call(disableMfa, { body: { code: totpCode(admin.secret) } })).status).toBe(401);
    expect(await prisma.twoFactor.count({ where: { userId: admin.id } })).toBe(1);
  });
});

describe("envoi du code de connexion", () => {
  test("la connexion dit si l'e-mail est parti ou non", async () => {
    const { email } = await createAdmin();
    await prisma.user.update({ where: { email }, data: { email: `envoi-${email}` } });
    const attempt = () => new TestClient().call(login, { body: { email: `envoi-${email}`, password: PASSWORD } });

    // Limite d'un envoi par minute : le code précédent reste valable
    expect((await attempt()).data).toMatchObject({ twoFactor: "email", codeSent: true });

    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 60 * 1000 });
    vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      vi.mocked(sendLoginCodeEmail).mockResolvedValueOnce({ ok: false, error: "panne" });
      expect((await attempt()).data).toMatchObject({ twoFactor: "email", codeSent: false });
    } finally {
      vi.useRealTimers();
      vi.restoreAllMocks();
    }
  });
});
