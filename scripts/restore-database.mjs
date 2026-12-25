// Restaure une sauvegarde dans une base VIDE où les migrations sont déjà appliquées.
// Usage : RESTORE_DATABASE_URL=<adresse> node scripts/restore-database.mjs <fichier.bin> [cle-sauvegarde.pem]
// L'adresse n'est jamais lue dans .env.local, et une base qui contient déjà des données est refusée.
import crypto from "crypto";
import fs from "fs";
import { pathToFileURL } from "url";
import { gunzipSync } from "zlib";

/** Voir encryptBackup() dans services/monitoring/backup.ts pour le format. */
export function decryptBackup(file, privateKey) {
  const key = crypto.privateDecrypt({ key: privateKey, oaepHash: "sha256" }, file.subarray(0, 512));
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, file.subarray(512, 524));
  decipher.setAuthTag(file.subarray(524, 540));
  return JSON.parse(gunzipSync(Buffer.concat([decipher.update(file.subarray(540)), decipher.final()])).toString("utf8"));
}

/** Une table passe après celles dont elle dépend. */
function sortByDependency(tables, links) {
  const byName = new Map(tables.map((table) => [table.name, table]));
  const sorted = new Set();
  const visit = (name, trail) => {
    if (sorted.has(name) || !byName.has(name)) return;
    if (trail.includes(name)) throw new Error(`Dépendance circulaire : ${[...trail, name].join(" → ")}`);
    for (const link of links) if (link.child === name && link.parent !== name) visit(link.parent, [...trail, name]);
    sorted.add(name);
  };
  for (const { name } of tables) visit(name, []);
  return [...sorted].map((name) => byName.get(name));
}

/** `db` : client Prisma. Tout est écrit, ou rien. Retourne le nombre de lignes par table. */
export async function restoreBackup(db, content) {
  return db.$transaction(
    async (tx) => {
      const applied = await tx.$queryRawUnsafe(`SELECT migration_name::text AS name FROM _prisma_migrations WHERE finished_at IS NOT NULL`);
      const missing = content.migrations.filter((name) => !applied.some((row) => row.name === name));
      if (missing.length > 0) throw new Error(`Migrations à appliquer d'abord : ${missing.join(", ")}`);

      const links = await tx.$queryRawUnsafe(
        `SELECT a.relname::text AS child, b.relname::text AS parent FROM pg_constraint c
         JOIN pg_class a ON a.oid = c.conrelid JOIN pg_class b ON b.oid = c.confrelid WHERE c.contype = 'f'`
      );
      const tables = sortByDependency(content.tables, links);
      for (const { name } of tables) {
        const [{ count }] = await tx.$queryRawUnsafe(`SELECT COUNT(*)::int AS count FROM "${name}"`);
        if (count > 0) throw new Error(`La base n'est pas vide (table ${name}) : restauration refusée.`);
      }

      const restored = {};
      for (const { name, columns, count, rows } of tables) {
        const list = columns.map((column) => `"${column}"`).join(", ");
        restored[name] = await tx.$executeRawUnsafe(
          `INSERT INTO "${name}" (${list}) SELECT ${list} FROM json_populate_recordset(NULL::"${name}", $1::text::json)`,
          rows
        );
        if (restored[name] !== count) throw new Error(`Table ${name} : ${restored[name]} lignes au lieu de ${count}.`);
      }
      return restored;
    },
    { timeout: 300_000, maxWait: 15_000 }
  );
}

async function main() {
  const [file, keyFile = "cle-sauvegarde.pem"] = process.argv.slice(2);
  const connectionString = process.env.RESTORE_DATABASE_URL;
  if (!file || !connectionString) throw new Error("Usage : RESTORE_DATABASE_URL=<adresse> node scripts/restore-database.mjs <fichier.bin> [clé.pem]");

  const content = decryptBackup(fs.readFileSync(file), fs.readFileSync(keyFile, "utf8"));
  console.log(`Sauvegarde du ${content.createdAt} vers ${new URL(connectionString).hostname}`);
  const { PrismaClient } = await import("@prisma/client");
  const { PrismaNeon } = await import("@prisma/adapter-neon");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
  try {
    const restored = await restoreBackup(db, content);
    console.log(`Restauration terminée : ${Object.values(restored).reduce((a, b) => a + b, 0)} lignes.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
