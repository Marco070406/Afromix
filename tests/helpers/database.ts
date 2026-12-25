import fs from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";

// Lu au chargement : les tests changent ensuite de dossier de travail
const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
const migrations = fs
  .readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
  .map((name) => ({ name, sql: fs.readFileSync(path.join(migrationsDir, name, "migration.sql"), "utf8") }));

export interface TestDatabase {
  prisma: PrismaClient;
  close: () => Promise<void>;
}

/** Base Postgres vide en mémoire, construite avec les vraies migrations et leur historique. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const database = new PGlite();
  await database.exec(`CREATE TABLE _prisma_migrations (migration_name TEXT, finished_at TIMESTAMPTZ)`);
  for (const { name, sql } of migrations) {
    await database.exec(sql);
    await database.query(`INSERT INTO _prisma_migrations VALUES ($1, now())`, [name]);
  }
  const prisma = new PrismaClient({ adapter: new PrismaPGlite(database) });
  return {
    prisma,
    close: async () => {
      await prisma.$disconnect();
      await database.close();
    },
  };
}
