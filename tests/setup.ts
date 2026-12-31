/**
 * Chaque fichier de test reçoit une base Postgres vide en mémoire, construite avec les vraies
 * migrations. Aucun test ne peut atteindre Neon, Vercel Blob, Redis ou la messagerie.
 */
import fs from "fs";
import os from "os";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeEach, vi } from "vitest";
import { currentCookies, currentHeaders } from "./helpers/client";
import { createTestDatabase } from "./helpers/database";

const EXTERNAL_SERVICES = /^(DATABASE_|REDIS_|BLOB_|STORAGE_|SMTP_|RESEND_|STRIPE_|VERCEL)/;
for (const name of Object.keys(process.env)) if (EXTERNAL_SERVICES.test(name)) delete process.env[name];

// lib/prisma.ts réutilise ce client au lieu d'ouvrir une connexion Neon
const { prisma, close } = await createTestDatabase();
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
    sendLoginCodeEmail: send(),
    sendPasswordResetEmail: send(),
    sendEventRejectionEmail: send(),
    sendEventApprovalEmail: send(),
    sendBookingInquiryEmail: send(),
    sendBookingResponseEmail: send(),
    sendErrorAlertEmail: send(),
    sendBackupEmail: send(),
  };
});

beforeEach(() => vi.clearAllMocks());

afterAll(async () => {
  await close();
  process.chdir(projectDir);
  fs.rmSync(workDir, { recursive: true, force: true });
});
