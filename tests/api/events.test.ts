import { beforeEach, describe, expect, test } from "vitest";
import { GET as list } from "@/app/(backend)/api/v1/events/route";
import { isPastEvent } from "@/lib/event-time";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj } from "../helpers/factories";

const HOUR = 60 * 60 * 1000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR);

describe("événements à venir et passés", () => {
  beforeEach(async () => {
    await prisma.event.deleteMany();
    await prisma.event.createMany({
      data: [
        { title: "dans un mois", startAt: at(720) },
        { title: "demain", startAt: at(24) },
        { title: "commencée ce soir", startAt: at(-3) },
        { title: "festival en cours", startAt: at(-48), endAt: at(5) },
        { title: "finie tôt", startAt: at(-3), endAt: at(-1) },
        { title: "la semaine dernière", startAt: at(-168) },
        { title: "l'an dernier", startAt: at(-8760) },
      ],
    });
  });

  const titles = async (query: Record<string, string>, client = new TestClient()) =>
    (await client.call(list, { query })).data.map((e: { title: string }) => e.title);

  test("chaque période a ses dates, dans le bon ordre", async () => {
    expect(await titles({ when: "upcoming" })).toEqual(["festival en cours", "commencée ce soir", "demain", "dans un mois"]);
    expect(await titles({ when: "past" })).toEqual(["finie tôt", "la semaine dernière", "l'an dernier"]);
    expect(await titles({})).toHaveLength(7);
  });

  test("l'affichage et l'API appliquent la même règle", async () => {
    const { data } = await new TestClient().call(list, { query: { when: "past" } });
    expect(data.every((e: { startAt: Date | string; endAt: Date | string | null }) => isPastEvent(JSON.parse(JSON.stringify(e))))).toBe(true);
    const upcoming = await new TestClient().call(list, { query: { when: "upcoming" } });
    expect(upcoming.data.some((e: object) => isPastEvent(JSON.parse(JSON.stringify(e))))).toBe(false);
  });

  test("la période ne montre pas au public un événement en attente", async () => {
    const dj = await createDj();
    await prisma.event.create({ data: { title: "en attente", startAt: at(48), status: "PENDING", createdById: dj.id } });
    expect(await titles({ when: "upcoming" })).not.toContain("en attente");
    expect(await titles({ when: "upcoming" }, dj.client)).toContain("en attente");
    expect(await titles({ when: "past" }, dj.client)).not.toContain("en attente");
  });
});
