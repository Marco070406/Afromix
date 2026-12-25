import { getSession } from "@/lib/auth";
import { forbidden, notFound, ok, serverError, unauthorized } from "@/lib/response";
import { resolveError } from "@/services/monitoring/errors";

// PATCH /api/v1/admin/errors/[id] — classe une erreur
export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== "ADMIN") return forbidden();

  try {
    const { id } = await params;
    return (await resolveError(id)) ? ok({ resolved: true }) : notFound("Erreur introuvable");
  } catch (err) {
    console.error("[PATCH /api/v1/admin/errors/[id]]", err);
    return serverError();
  }
}
