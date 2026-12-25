import { ok, serviceUnavailable } from "@/lib/response";
import { isBackupLate } from "@/services/monitoring/backup";

const CDN_SECONDS = 60;

// GET /api/v1/health — contrôlée toutes les heures par .github/workflows/surveillance.yml
export async function GET(): Promise<Response> {
  try {
    if (await isBackupLate()) return serviceUnavailable("Sauvegarde en retard");
    return ok({ status: "ok" }, { cdnSeconds: CDN_SECONDS });
  } catch (err) {
    console.error("[GET /api/v1/health]", err);
    return serviceUnavailable("Base de données injoignable");
  }
}
