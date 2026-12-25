// Crée la paire de clés des sauvegardes. À lancer une seule fois : avec une nouvelle clé,
// les anciennes sauvegardes ne se lisent plus qu'avec l'ancienne.
// - Clé publique : lib/backup-public-key.ts (dans le dépôt, ne sert qu'à chiffrer).
// - Clé privée : cle-sauvegarde.pem (ignorée par Git, à copier dans un endroit sûr).
import crypto from "crypto";
import fs from "fs";

const PRIVATE_FILE = "cle-sauvegarde.pem";
if (fs.existsSync(PRIVATE_FILE)) throw new Error(`${PRIVATE_FILE} existe déjà : rien n'a été changé.`);

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 4096,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
fs.writeFileSync(PRIVATE_FILE, privateKey, { flag: "wx", mode: 0o600 });
fs.writeFileSync(
  "lib/backup-public-key.ts",
  `/** Chiffre les sauvegardes ; ne permet pas de les lire. Créée par scripts/create-backup-key.mjs. */\nexport const BACKUP_PUBLIC_KEY = \`${publicKey}\`;\n`
);
console.log(`Clé privée enregistrée dans ${PRIVATE_FILE}. Copiez-la hors de cet ordinateur : sans elle, aucune sauvegarde n'est lisible.`);
