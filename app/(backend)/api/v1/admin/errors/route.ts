import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { forbidden, ok, serverError, unauthorized } from "@/lib/response";
import { listErrors } from "@/services/monitoring/errors";

// GET /api/v1/admin/errors?resolved=true
export async function GET(request: NextRequest): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== "ADMIN") return forbidden();

  try {
    return ok(await listErrors(request.nextUrl.searchParams.get("resolved") === "true"));
  } catch (err) {
    console.error("[GET /api/v1/admin/errors]", err);
    return serverError();
  }
}
