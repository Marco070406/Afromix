import { describe, expect, test } from "vitest";
import { PATCH as setContent } from "@/app/(backend)/api/v1/admin/content/[type]/[id]/route";
import { PATCH as closeReport } from "@/app/(backend)/api/v1/admin/reports/[id]/route";
import { GET as listReports } from "@/app/(backend)/api/v1/admin/reports/route";
import { POST as confirmAudio } from "@/app/(backend)/api/v1/mixes/[id]/audio/confirm/route";
import { POST as requestUpload } from "@/app/(backend)/api/v1/mixes/[id]/audio/route";
import { GET as getMix, PATCH as updateMix } from "@/app/(backend)/api/v1/mixes/[id]/route";
import { PUT as uploadFile } from "@/app/(backend)/api/v1/upload/local/route";
import { POST as report } from "@/app/(backend)/api/v1/reports/route";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createAdmin, createDj, createListener, createPublishedMix } from "../helpers/factories";
import { MP3 } from "../helpers/files";

const reportBody = (targetId: string) => ({ targetType: "MIX", targetId, reason: "COPYRIGHT" });
const statusOf = async (id: string) => (await prisma.mix.findUnique({ where: { id } }))?.status;

describe("signalement", () => {
  test("un mix signalé puis retiré par un administrateur n'est plus visible", async () => {
    const [dj, listener, admin] = [await createDj(), await createListener(), await createAdmin()];
    const mix = await createPublishedMix(dj);

    const { data } = await listener.client.call(report, { body: reportBody(mix.id) });
    const list = await admin.client.call(listReports);
    expect(list.data).toMatchObject([{ id: data.id, target: { label: mix.title, href: `/mixes/${mix.slug}`, removed: false } }]);

    await admin.client.call(setContent, { params: { type: "mix", id: mix.id }, body: { status: "REMOVED" } });
    await admin.client.call(closeReport, { params: { id: data.id }, body: { status: "ACTION_TAKEN" } });
    expect((await new TestClient().call(getMix, { params: { id: mix.slug } })).status).toBe(404);
    expect(await prisma.auditLog.count({ where: { actorId: admin.id, targetId: mix.id } })).toBe(1);
  });

  test("signaler deux fois le même contenu ne crée qu'un signalement", async () => {
    const [dj, listener] = [await createDj(), await createListener()];
    const mix = await createPublishedMix(dj);
    await listener.client.call(report, { body: reportBody(mix.id) });
    await listener.client.call(report, { body: reportBody(mix.id) });
    expect(await prisma.report.count({ where: { targetId: mix.id } })).toBe(1);
  });

  test("il faut un compte pour signaler", async () => {
    const mix = await createPublishedMix(await createDj());
    expect((await new TestClient().call(report, { body: reportBody(mix.id) })).status).toBe(401);
  });

  test("les outils d'administration sont fermés aux autres comptes", async () => {
    const dj = await createDj();
    const mix = await createPublishedMix(dj);
    expect((await dj.client.call(listReports)).status).toBe(403);
    const attempt = await dj.client.call(setContent, { params: { type: "mix", id: mix.id }, body: { status: "REMOVED" } });
    expect(attempt.status).toBe(403);
  });

  test("un DJ ne peut pas remettre en ligne un mix retiré", async () => {
    const dj = await createDj();
    const mix = await createPublishedMix(dj);
    const params = { id: mix.id };
    await prisma.mix.update({ where: params, data: { status: "REMOVED" } });

    expect((await dj.client.call(updateMix, { params, body: { status: "PUBLISHED" } })).status).toBe(403);
    expect(await statusOf(mix.id)).toBe("REMOVED");

    // Envoyer un nouvel audio ne doit pas non plus lever la sanction
    const { data } = await dj.client.call(requestUpload, { params, body: { contentType: "audio/mpeg" } });
    if (data?.key) {
      await dj.client.call(uploadFile, { query: { key: data.key }, body: MP3, headers: { "content-type": "audio/mpeg" } });
      expect((await dj.client.call(confirmAudio, { params, body: { key: data.key } })).status).toBe(200);
    }
    expect(await statusOf(mix.id)).toBe("REMOVED");
  });
});
