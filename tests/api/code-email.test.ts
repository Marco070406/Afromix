import { afterEach, beforeEach, expect, test, vi } from "vitest";

const sendMail = vi.hoisted(() => vi.fn(async (_mail: { to: string; subject: string; html: string; attachments?: { filename: string; content: Buffer }[] }) => ({})));
vi.unmock("@/lib/email");
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

beforeEach(() => {
  vi.stubEnv("SMTP_USER", "envoi@example.test");
  vi.stubEnv("SMTP_PASS", "essai");
});
afterEach(() => vi.unstubAllEnvs());

test("le code de connexion part à l'adresse de l'administrateur", async () => {
  const { sendLoginCodeEmail } = await vi.importActual<typeof import("@/lib/email")>("@/lib/email");
  expect(await sendLoginCodeEmail("admin@example.test", "012345")).toEqual({ ok: true });

  const mail = sendMail.mock.lastCall![0];
  expect(mail.to).toBe("admin@example.test");
  expect(mail.subject).toContain("012345");
  expect(mail.html).toContain("012345");
  expect(mail.html).toContain("Connexion à l&#39;administration");
});

test("l'e-mail d'inscription garde son texte et échappe le nom", async () => {
  const { sendVerificationEmail } = await vi.importActual<typeof import("@/lib/email")>("@/lib/email");
  await sendVerificationEmail("awa@example.test", "<b>Awa</b>", "654321");

  const { html } = sendMail.mock.lastCall![0];
  expect(html).toContain("Bienvenue, &lt;b&gt;Awa&lt;/b&gt;");
  expect(html).toContain("654321");
  expect(html).toContain("activer ton compte AfroMix");
});

test("la sauvegarde part en pièce jointe, sans être modifiée", async () => {
  const { sendBackupEmail } = await vi.importActual<typeof import("@/lib/email")>("@/lib/email");
  const file = Buffer.from([0, 255, 10, 13]);
  expect(await sendBackupEmail("boite@example.test", { day: "2026-12-31", rowCount: 42, file })).toEqual({ ok: true });
  const mail = sendMail.mock.lastCall![0];
  expect(mail).toMatchObject({ to: "boite@example.test", subject: "Sauvegarde AfroMix" });
  expect(mail.attachments).toEqual([{ filename: "afromix-2026-12-31.bin", content: file }]);
});
