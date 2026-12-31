import crypto from "crypto";
import { gzipSync } from "zlib";
import { BACKUP_PUBLIC_KEY } from "@/lib/backup-public-key";
import { sendBackupEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { deleteObject, uploadObject } from "@/lib/storage";

/** Codes à usage unique et données de surveillance : inutiles après une restauration. */
const SKIPPED_TABLES = ["_prisma_migrations", "email_verifications", "password_resets", "error_events", "backups"];
const KEPT_BACKUPS = 14;
/** La route est publique : un second appel dans la journée ne refait rien. */
const MIN_INTERVAL_MS = 20 * 60 * 60 * 1000;
const LATE_AFTER_MS = 50 * 60 * 60 * 1000;
/** Gmail refuse au-delà de 25 Mo, et un fichier joint grossit d'environ 37 % pendant l'envoi. */
const MAX_EMAIL_BYTES = 17 * 1024 * 1024;
const TRANSACTION_TIMEOUT_MS = 45_000;

export interface BackupContent {
  createdAt: string;
  migrations: string[];
  /** `rows` reste le texte JSON produit par Postgres, pour ne rien perdre en le relisant. */
  tables: { name: string; columns: string[]; count: number; rows: string }[];
}

/** Copie toutes les tables au même instant, même si le site écrit pendant ce temps. */
export async function exportDatabase(): Promise<BackupContent> {
  return prisma.$transaction(
    async (tx) => {
      const migrations = await tx.$queryRawUnsafe<{ name: string }[]>(
        `SELECT migration_name::text AS name FROM _prisma_migrations WHERE finished_at IS NOT NULL ORDER BY 1`
      );
      const columns = await tx.$queryRawUnsafe<{ table: string; column: string }[]>(
        `SELECT c.table_name::text AS "table", c.column_name::text AS "column"
         FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema, table_name)
         WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' ORDER BY 1, c.ordinal_position`
      );
      const names = [...new Set(columns.map((c) => c.table))].filter((name) => !SKIPPED_TABLES.includes(name));
      const tables: BackupContent["tables"] = [];
      for (const name of names) {
        // Nom lu dans le catalogue de la base, jamais fourni par un visiteur
        const [result] = await tx.$queryRawUnsafe<{ rows: string; count: number }[]>(
          `SELECT COALESCE(json_agg(t), '[]')::text AS rows, COUNT(*)::int AS count FROM "${name}" t`
        );
        tables.push({ name, columns: columns.filter((c) => c.table === name).map((c) => c.column), ...result });
      }
      return { createdAt: new Date().toISOString(), migrations: migrations.map((m) => m.name), tables };
    },
    { isolationLevel: "RepeatableRead", timeout: TRANSACTION_TIMEOUT_MS, maxWait: 10_000 }
  );
}

/**
 * Chiffre avec la clé publique : seule la clé privée, absente du serveur et du dépôt, peut relire.
 * Format : 512 octets (clé AES chiffrée en RSA) + 12 (iv) + 16 (contrôle) + contenu compressé.
 */
export function encryptBackup(content: BackupContent, publicKey: string = BACKUP_PUBLIC_KEY): Buffer {
  const key = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(content))), cipher.final()]);
  return Buffer.concat([crypto.publicEncrypt({ key: publicKey, oaepHash: "sha256" }, key), iv, cipher.getAuthTag(), body]);
}

const lastBackup = () => prisma.backup.findFirst({ orderBy: { createdAt: "desc" } });

export async function isBackupLate(): Promise<boolean> {
  const last = await lastBackup();
  return !last || Date.now() - last.createdAt.getTime() > LATE_AFTER_MS;
}

async function deleteOldBackups(): Promise<void> {
  const old = await prisma.backup.findMany({ orderBy: { createdAt: "desc" }, skip: KEPT_BACKUPS });
  for (const { id, key } of old) {
    await deleteObject(key);
    await prisma.backup.delete({ where: { id } });
  }
}

/**
 * Deuxième copie hors de Vercel, dans la boîte qui expédie les e-mails du site.
 * Un échec n'annule pas la sauvegarde : il apparaît dans Administration > Erreurs.
 */
async function emailCopy(day: string, rowCount: number, file: Buffer): Promise<void> {
  const mailbox = process.env.SMTP_USER;
  if (!mailbox) return;
  if (file.length > MAX_EMAIL_BYTES) {
    console.error("[sauvegarde] fichier trop gros pour l'e-mail : choisir un autre endroit pour la deuxième copie");
    return;
  }
  await sendBackupEmail(mailbox, { day, rowCount, file });
}

/** Sauvegarde du jour. Retourne false si une sauvegarde récente existe déjà. */
export async function runDailyBackup(): Promise<boolean> {
  const last = await lastBackup();
  if (last && Date.now() - last.createdAt.getTime() < MIN_INTERVAL_MS) return false;

  const content = await exportDatabase();
  const file = encryptBackup(content);
  const day = content.createdAt.slice(0, 10);
  // Nom non devinable : le stockage est public, même si le contenu est chiffré
  const key = `backups/${day}-${crypto.randomBytes(16).toString("hex")}.bin`;
  await uploadObject(key, file, { contentType: "application/octet-stream" });
  const rowCount = content.tables.reduce((sum, table) => sum + table.count, 0);
  await prisma.backup.create({ data: { key, sizeBytes: file.length, rowCount } });
  await deleteOldBackups();
  await emailCopy(day, rowCount, file);
  return true;
}
