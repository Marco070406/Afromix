import { z } from "zod";
import { getSession } from "@/lib/auth";
import { badRequest, ok, serverError, unauthorized } from "@/lib/response";
import { getPreferences, updatePreferences } from "@/services/notifications/preferences";

const preferencesSchema = z
  .object({ notifyMixes: z.boolean(), notifyEvents: z.boolean(), notifyComments: z.boolean() })
  .partial()
  .strict();

// GET /api/v1/notifications/preferences
export async function GET(): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const preferences = await getPreferences(session.sub);
    return preferences ? ok(preferences) : unauthorized();
  } catch (err) {
    console.error("[GET /api/v1/notifications/preferences]", err);
    return serverError();
  }
}

// PATCH /api/v1/notifications/preferences — seuls les choix envoyés changent
export async function PATCH(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  const parsed = preferencesSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Validation error", parsed.error.flatten().fieldErrors);

  try {
    return ok(await updatePreferences(session.sub, parsed.data));
  } catch (err) {
    console.error("[PATCH /api/v1/notifications/preferences]", err);
    return serverError();
  }
}
