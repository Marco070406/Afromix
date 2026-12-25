import { clientIp, limitOrNull } from "@/lib/redis";
import { ok, serverError } from "@/lib/response";
import { runDailyBackup } from "@/services/monitoring/backup";

export const maxDuration = 60;

// GET /api/v1/cron/backup — appelée chaque nuit par Vercel (vercel.json).
// Sans secret : un appel de plus dans la journée ne fait rien et la réponse ne révèle rien.
export async function GET(request: Request): Promise<Response> {
  const limited = await limitOrNull("backup", clientIp(request.headers), 5, 3600);
  if (limited) return limited;

  try {
    return ok({ created: await runDailyBackup() });
  } catch (err) {
    console.error("[GET /api/v1/cron/backup]", err);
    return serverError();
  }
}
