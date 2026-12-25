// Branche cet ordinateur sur une copie (« branche » Neon) de la base, pour ne plus toucher à celle du site.
// Usage : node scripts/use-dev-database.mjs ep-xxxx.c-2.eu-west-2.aws.neon.tech
//
// - Une branche Neon garde les mêmes identifiants : seul l'hôte change dans .env.local.
// - BLOB_READ_WRITE_TOKEN est mis en commentaire : la copie contient les adresses des vrais fichiers,
//   qu'une suppression en local effacerait. Les nouveaux fichiers vont dans public/uploads.
// - Rien n'est écrit si la connexion à la copie échoue. Aucune valeur secrète n'est affichée.
import fs from "fs";
import { pathToFileURL } from "url";

const ENV_FILE = ".env.local";
const HOST_PATTERN = /^ep-[a-z0-9-]+(\.[a-z0-9-]+)+\.neon\.tech$/;

/** « ep-abc-pooler.c-2… » → « ep-abc.c-2… » */
const directHost = (host) => host.replace(/^([^.]+?)-pooler\./, "$1.");
const pooledHost = (host) => directHost(host).replace(/^([^.]+)\./, "$1-pooler.");

function readUrl(text, key) {
  const raw = text.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1]?.trim().replace(/^(["'])(.*)\1$/, "$2");
  if (!raw) throw new Error(`${key} est absent de ${ENV_FILE}.`);
  return new URL(raw);
}

/** Renvoie le nouveau contenu du fichier et l'adresse à tester. */
export function switchEnv(text, requestedHost) {
  const host = directHost(requestedHost.trim());
  if (!HOST_PATTERN.test(host)) throw new Error("Donnez seulement l'hôte Neon, par exemple ep-xxxx.c-2.eu-west-2.aws.neon.tech");
  const pooled = readUrl(text, "DATABASE_URL");
  const direct = readUrl(text, "DATABASE_URL_UNPOOLED");
  const previousHost = directHost(direct.hostname);
  if ([previousHost, directHost(pooled.hostname)].includes(host)) throw new Error("C'est déjà la base utilisée actuellement.");

  const next = text
    .replace(/^DATABASE_URL=.*$/m, (line) => line.replace(pooled.hostname, pooledHost(host)))
    .replace(/^DATABASE_URL_UNPOOLED=.*$/m, (line) => line.replace(direct.hostname, host))
    .replace(/^BLOB_READ_WRITE_TOKEN=/m, "# (stockage du site, désactivé en local) BLOB_READ_WRITE_TOKEN=");
  return { next, previousHost, url: readUrl(next, "DATABASE_URL").href };
}

async function main() {
  const { next, previousHost, url } = switchEnv(fs.readFileSync(ENV_FILE, "utf8"), process.argv[2] ?? "");
  const { PrismaClient } = await import("@prisma/client");
  const { PrismaNeon } = await import("@prisma/adapter-neon");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: url }), log: [] });
  try {
    const [users, mixes] = await Promise.all([db.user.count(), db.mix.count()]);
    console.log(`Connexion à la copie réussie : ${users} comptes, ${mixes} mixes.`);
  } finally {
    await db.$disconnect();
  }
  fs.writeFileSync(ENV_FILE, next);
  console.log(`${ENV_FILE} mis à jour. Ancien hôte (base du site) : ${previousHost}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Rien n'a été modifié. ${error.message}`);
    process.exit(1);
  });
}
