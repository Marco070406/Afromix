import { describe, expect, test, vi } from "vitest";
import { api } from "@/app/(frontend)/lib/api/client";

const respond = (response: Response) => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

describe("client de l'API", () => {
  test("une suppression sans contenu est une réussite", async () => {
    respond(new Response(null, { status: 204 }));
    await expect(api.delete("/mixes/x")).resolves.toMatchObject({ success: true });
  });

  test("un refus reste une erreur, avec ou sans explication", async () => {
    respond(Response.json({ success: false, error: "Mix not found" }, { status: 404 }));
    await expect(api.delete("/mixes/x")).rejects.toThrow("Mix not found");
    respond(new Response("panne", { status: 502 }));
    await expect(api.delete("/mixes/x")).rejects.toMatchObject({ status: 502 });
  });
});
