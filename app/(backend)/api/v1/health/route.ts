import { cacheState } from "@/lib/redis";
import { ok, serviceUnavailable } from "@/lib/response";
import { isBackupLate } from "@/services/monitoring/backup";

const CDN_SECONDS = 60;

// GET /api/v1/health — contrôlée toutes les heures par .github/workflows/surveillance.yml
export async function GET(): Promise<Response> {
  try {
    if (await isBackupLate()) return serviceUnavailable("Sauvegarde en retard");
    // Une panne de Redis ralentit le site sans l'arrêter : elle est indiquée, pas signalée comme une panne
    return ok({ status: "ok", memoire: await cacheState() }, { cdnSeconds: CDN_SECONDS });
  } catch (err) {
    console.error("[GET /api/v1/health]", err);
    return serviceUnavailable("Base de données injoignable");
  }
}
