import crypto from "crypto";
import fs from "fs";
import path from "path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { GET as runBackup } from "@/app/(backend)/api/v1/cron/backup/route";
import { GET as health } from "@/app/(backend)/api/v1/health/route";
import { POST as like } from "@/app/(backend)/api/v1/likes/route";
import { sendBackupEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { decryptBackup, restoreBackup } from "@/scripts/restore-database.mjs";
import { encryptBackup, exportDatabase } from "@/services/monitoring/backup";
import { TestClient } from "../helpers/client";
import { createTestDatabase } from "../helpers/database";
import { createAdmin, createDj, createListener, createPublishedMix } from "../helpers/factories";

const newKeys = () =>
  crypto.generateKeyPairSync("rsa", {
    modulusLength: 4096,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

const DAY_MS = 24 * 60 * 60 * 1000;
const ageBackups = (days: number) => prisma.backup.updateMany({ data: { createdAt: new Date(Date.now() - days * DAY_MS) } });
const backupFile = (key: string) => path.join(process.cwd(), "public", "uploads", key);

async function fillDatabase(): Promise<void> {
  const [dj, listener, admin] = [await createDj(), await createListener(), await createAdmin()];
  const mix = await createPublishedMix(dj);
  await prisma.mix.update({ where: { id: mix.id }, data: { title: "Été à Lomé 🎧 'l\"apostrophe'", tags: ["été", "a,b"], waveform: [0, 50, 100] } });
  await listener.client.call(like, { body: { targetType: "MIX", targetId: mix.id } });
  // Une réponse créée avant son commentaire parent dans l'ordre des lignes
  const parent = await prisma.comment.create({ data: { userId: dj.id, mixId: mix.id, content: "parent" } });
  await prisma.comment.create({ data: { userId: listener.id, mixId: mix.id, content: "réponse", parentId: parent.id } });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "TEST", targetType: "MIX", targetId: mix.id, details: { a: [1, null] } } });
}

// Deux bases complètes à construire : long quand tous les fichiers de test tournent ensemble
const RESTORE_TIMEOUT_MS = 60_000;

describe("sauvegarde", () => {
  test("une base vide restaurée est identique à l'originale", async () => {
    await fillDatabase();
    const { publicKey, privateKey } = newKeys();
    const original = await exportDatabase();
    const file = encryptBackup(original, publicKey);
    expect(file.includes("example.test")).toBe(false);

    const target = await createTestDatabase();
    try {
      const content = decryptBackup(file, privateKey);
      await restoreBackup(target.prisma, content);
      for (const { name, count } of original.tables) {
        const sql = `SELECT COALESCE(json_agg(t ORDER BY t::text), '[]')::text AS rows FROM "${name}" t`;
        const [before, after] = await Promise.all([prisma.$queryRawUnsafe(sql), target.prisma.$queryRawUnsafe(sql)]);
        expect(after, `${name} (${count} lignes)`).toEqual(before);
      }
      expect(await target.prisma.comment.count({ where: { parentId: { not: null } } })).toBe(1);
      // Une base qui contient déjà des données est refusée
      await expect(restoreBackup(target.prisma, content)).rejects.toThrow("n'est pas vide");
    } finally {
      await target.close();
    }
  }, RESTORE_TIMEOUT_MS);

  test("un fichier modifié ou une autre clé ne se lit pas", async () => {
    const { publicKey, privateKey } = newKeys();
    const file = encryptBackup(await exportDatabase(), publicKey);
    expect(() => decryptBackup(file, newKeys().privateKey)).toThrow();
    file[file.length - 1] ^= 1;
    expect(() => decryptBackup(file, privateKey)).toThrow();
  });

  test("une seule sauvegarde par jour, 14 gardées, et une alerte en cas de retard", async () => {
    const run = async () => (await new TestClient().call(runBackup)).data;
    const healthStatus = async () => (await new TestClient().call(health)).status;
    expect(await healthStatus()).toBe(503);
    expect(await run()).toEqual({ created: true });
    expect(await run()).toEqual({ created: false });
    expect(await healthStatus()).toBe(200);

    const [first] = await prisma.backup.findMany();
    expect(fs.statSync(backupFile(first.key)).size).toBe(first.sizeBytes);
    await ageBackups(20);
    expect(await healthStatus()).toBe(503);
    await prisma.backup.createMany({
      data: Array.from({ length: 13 }, (_, i) => ({ key: `backups/${i}.bin`, sizeBytes: 1, rowCount: 1, createdAt: new Date(Date.now() - (i + 1) * DAY_MS) })),
    });
    expect(await run()).toEqual({ created: true });
    expect(await prisma.backup.count()).toBe(14);
    expect(fs.existsSync(backupFile(first.key))).toBe(false);
  });
});

describe("copie hors de Vercel", () => {
  afterEach(() => vi.unstubAllEnvs());
  const run = async () => (await new TestClient().call(runBackup)).data;

  test("la boîte du site reçoit exactement le fichier sauvegardé, une fois par jour", async () => {
    vi.stubEnv("SMTP_USER", "boite@example.test");
    await prisma.backup.deleteMany();
    expect(await run()).toEqual({ created: true });
    expect(await run()).toEqual({ created: false });

    const { key, rowCount } = await prisma.backup.findFirstOrThrow();
    const copy = { day: new Date().toISOString().slice(0, 10), rowCount, file: fs.readFileSync(backupFile(key)) };
    expect(vi.mocked(sendBackupEmail).mock.calls).toEqual([["boite@example.test", copy]]);
  });

  test("un e-mail refusé ou absent n'empêche pas la sauvegarde", async () => {
    await prisma.backup.deleteMany();
    expect(await run()).toEqual({ created: true });
    expect(sendBackupEmail).not.toHaveBeenCalled();

    vi.stubEnv("SMTP_USER", "boite@example.test");
    vi.mocked(sendBackupEmail).mockResolvedValueOnce({ ok: false, error: "refusé" });
    await prisma.backup.deleteMany();
    expect(await run()).toEqual({ created: true });
    expect(await prisma.backup.count()).toBe(1);
  });
});
