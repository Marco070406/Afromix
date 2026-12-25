/**
 * Chaque fichier de test reçoit une base Postgres vide en mémoire, construite avec les vraies
 * migrations. Aucun test ne peut atteindre Neon, Vercel Blob, Redis ou la messagerie.
 */
import fs from "fs";
import os from "os";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { afterAll, beforeEach, vi } from "vitest";
import { currentCookies, currentHeaders } from "./helpers/client";

const EXTERNAL_SERVICES = /^(DATABASE_|REDIS_|BLOB_|STORAGE_|SMTP_|RESEND_|STRIPE_|VERCEL)/;
for (const name of Object.keys(process.env)) if (EXTERNAL_SERVICES.test(name)) delete process.env[name];

const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
const migrations = fs
  .readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const database = new PGlite();
for (const name of migrations) await database.exec(fs.readFileSync(path.join(migrationsDir, name, "migration.sql"), "utf8"));

// lib/prisma.ts réutilise ce client au lieu d'ouvrir une connexion Neon
const prisma = new PrismaClient({ adapter: new PrismaPGlite(database) });
(globalThis as unknown as { prisma: PrismaClient }).prisma = prisma;

// Les fichiers envoyés vont dans un dossier temporaire, pas dans public/uploads
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "afromix-test-"));
const projectDir = process.cwd();
process.chdir(workDir);

vi.mock("next/headers", () => ({
  cookies: async () => currentCookies(),
  headers: async () => currentHeaders(),
}));

vi.mock("@/lib/email", () => {
  const send = () => vi.fn(async () => ({ ok: true }));
  return {
    sendVerificationEmail: send(),
    sendPasswordResetEmail: send(),
    sendEventRejectionEmail: send(),
    sendEventApprovalEmail: send(),
    sendBookingInquiryEmail: send(),
    sendBookingResponseEmail: send(),
  };
});

beforeEach(() => vi.clearAllMocks());

afterAll(async () => {
  await prisma.$disconnect();
  await database.close();
  process.chdir(projectDir);
  fs.rmSync(workDir, { recursive: true, force: true });
});
