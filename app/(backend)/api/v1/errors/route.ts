import { z } from "zod";
import { clientIp, limitOrNull } from "@/lib/redis";
import { badRequest, noContent } from "@/lib/response";
import { recordError } from "@/services/monitoring/errors";

const clientErrorSchema = z.object({
  message: z.string().min(1).max(1000),
  stack: z.string().max(5000).optional(),
  path: z.string().max(500).optional(),
});

// POST /api/v1/errors — erreur survenue dans le navigateur d'un visiteur
export async function POST(request: Request): Promise<Response> {
  const limited = await limitOrNull("client-error", clientIp(request.headers), 10, 600);
  if (limited) return limited;

  let body: unknown;
  try { body = await request.json(); } catch { return badRequest("Invalid JSON body"); }
  const parsed = clientErrorSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation error", parsed.error.flatten().fieldErrors);

  await recordError({ source: "CLIENT", ...parsed.data });
  return noContent();
}
