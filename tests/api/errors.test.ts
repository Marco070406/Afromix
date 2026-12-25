import { beforeEach, describe, expect, test, vi } from "vitest";
import { PATCH as resolve } from "@/app/(backend)/api/v1/admin/errors/[id]/route";
import { GET as list } from "@/app/(backend)/api/v1/admin/errors/route";
import { POST as reportFromBrowser } from "@/app/(backend)/api/v1/errors/route";
import { sendErrorAlertEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { captureConsoleErrors, captureRequestError } from "@/services/monitoring/console-capture";
import { recordError } from "@/services/monitoring/errors";
import { TestClient } from "../helpers/client";
import { createAdmin, createDj, type TestAccount } from "../helpers/factories";

const ALERT_EMAIL = "alertes@example.test";
const server = (message: string, extra: object = {}) => recordError({ source: "SERVER", message, ...extra });

describe("suivi des erreurs", () => {
  let admin: TestAccount;

  beforeEach(async () => {
    vi.stubEnv("ERROR_ALERT_EMAIL", ALERT_EMAIL);
    await prisma.user.deleteMany();
    await prisma.errorEvent.deleteMany();
    admin = await createAdmin();
  });

  test("une erreur répétée est comptée, avec un seul e-mail d'alerte", async () => {
    await Promise.all([1, 2, 3].map((n) => server(`Échec du mix ${n}`, { path: "/mixes/a?token=secret" })));

    expect(await prisma.errorEvent.findMany()).toMatchObject([{ count: 3, path: "/mixes/a" }]);
    expect(sendErrorAlertEmail).toHaveBeenCalledTimes(1);
    expect(sendErrorAlertEmail).toHaveBeenCalledWith(ALERT_EMAIL, expect.objectContaining({ path: "/mixes/a" }));
  });

  test("les e-mails sont limités à 5 par heure, sans perdre d'erreur", async () => {
    for (const name of ["a", "b", "c", "d", "e", "f", "g"]) await server(`Panne ${name}`);
    expect(sendErrorAlertEmail).toHaveBeenCalledTimes(5);
    expect(await prisma.errorEvent.count()).toBe(7);
  });

  test("les données personnelles et les accès ne sont pas enregistrés", async () => {
    await server("Refus de postgresql://user:motdepasse@hote/db pour awa@example.test");
    await server("[POST /api/v1/x] \nInvalid `prisma.user.create()` invocation:\n\n{ data: { displayName: 'Awa Diallo' } }\n\nUnique constraint failed", {
      stack: "Error: Awa Diallo\n    at f (/app/a.js:1:2)",
    });
    const saved = JSON.stringify(await prisma.errorEvent.findMany());
    expect(saved).not.toMatch(/motdepasse|awa@|Diallo/);
    expect(saved).toContain("[POST /api/v1/x] Unique constraint failed");
    expect(saved).toContain("/app/a.js:1:2");
  });

  test("une erreur classée qui revient est rouverte et signalée à nouveau", async () => {
    await server("Panne");
    const [error] = (await admin.client.call(list)).data;
    expect((await admin.client.call(resolve, { params: { id: error.id } })).status).toBe(200);
    expect((await admin.client.call(list)).data).toEqual([]);

    await server("Panne");
    expect((await admin.client.call(list)).data).toMatchObject([{ id: error.id, count: 2 }]);
    expect(sendErrorAlertEmail).toHaveBeenCalledTimes(2);
  });

  test("les échecs des routes sont captés une seule fois, sans gêner la console", async () => {
    const original = console.error;
    const output = vi.fn();
    console.error = output;
    try {
      captureConsoleErrors();
      const failure = new Error("base coupée");
      console.error("[GET /api/v1/mixes]", failure);
      await captureRequestError(failure, "/api/v1/mixes");
      console.error("[bookings] e-mail non envoyé");
      console.error("message sans rapport");
      await vi.waitFor(async () => expect(await prisma.errorEvent.count()).toBe(2));
      expect(output).toHaveBeenCalledTimes(3);
    } finally {
      console.error = original;
    }
    expect((await prisma.errorEvent.findMany({ orderBy: { message: "asc" } })).map((e) => [e.message, e.count])).toEqual([
      ["[bookings] e-mail non envoyé", 1],
      ["[GET /api/v1/mixes] base coupée", 1],
    ].sort());
  });

  test("une erreur du navigateur s'affiche sans e-mail, et l'envoi est limité", async () => {
    const visitor = new TestClient();
    const send = () => visitor.call(reportFromBrowser, { body: { message: "x is undefined", path: "/explore" } });
    expect((await send()).status).toBe(204);
    expect((await admin.client.call(list)).data).toMatchObject([{ source: "CLIENT", path: "/explore" }]);
    expect(sendErrorAlertEmail).not.toHaveBeenCalled();
    for (let i = 0; i < 9; i++) await send();
    expect((await send()).status).toBe(429);
  });

  test("les erreurs sont réservées aux administrateurs", async () => {
    const dj = await createDj();
    expect((await dj.client.call(list)).status).toBe(403);
    expect((await dj.client.call(resolve, { params: { id: "x" } })).status).toBe(403);
    expect((await new TestClient().call(list)).status).toBe(401);
  });
});
