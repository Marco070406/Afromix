import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "") } },
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // Un processus par fichier : chacun a sa base en mémoire et son dossier d'envoi
    pool: "forks",
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
