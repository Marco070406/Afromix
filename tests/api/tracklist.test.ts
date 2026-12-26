import { describe, expect, test } from "vitest";
import { DELETE as removeTrack, GET as readTracklist, POST as addTrack } from "@/app/(backend)/api/v1/mixes/[id]/tracklist/route";
import { createDj, createPublishedMix, type TestDj } from "../helpers/factories";

interface Entry {
  id: string;
  title: string;
  position: number;
  startSec: number | null;
}

const add = (dj: TestDj, id: string, title: string, position: number) =>
  dj.client.call(addTrack, { params: { id }, body: { title, position, startSec: position * 60 } });

const read = async (dj: TestDj, id: string): Promise<Entry[]> => (await dj.client.call(readTracklist, { params: { id } })).data;

const summary = (entries: Entry[]) => entries.map(({ title, position }) => `${position} ${title}`);

async function createTracklist(titles: string[]) {
  const dj = await createDj();
  const { id } = await createPublishedMix(dj);
  for (const [position, title] of titles.entries()) {
    expect((await add(dj, id, title, position)).status).toBe(201);
  }
  return { dj, id };
}

describe("tracklist d'un mix", () => {
  test("un morceau inséré au milieu ou au début décale les suivants", async () => {
    const { dj, id } = await createTracklist(["A", "B", "C", "D"]);

    expect((await add(dj, id, "Milieu", 2)).status).toBe(201);
    expect(summary(await read(dj, id))).toEqual(["0 A", "1 B", "2 Milieu", "3 C", "4 D"]);

    expect((await add(dj, id, "Début", 0)).status).toBe(201);
    expect(summary(await read(dj, id))).toEqual(["0 Début", "1 A", "2 B", "3 Milieu", "4 C", "5 D"]);
  });

  test("retirer un morceau renumérote les suivants et garde leurs minutages", async () => {
    const { dj, id } = await createTracklist(["A", "B", "C", "D"]);
    const [, second] = await read(dj, id);

    expect((await dj.client.call(removeTrack, { params: { id }, query: { itemId: second.id } })).status).toBe(200);
    const left = await read(dj, id);
    expect(summary(left)).toEqual(["0 A", "1 C", "2 D"]);
    expect(left.map((entry) => entry.startSec)).toEqual([0, 120, 180]);
  });

  test("un autre DJ ne peut ni ajouter ni retirer un morceau", async () => {
    const { dj, id } = await createTracklist(["A", "B"]);
    const other = await createDj();
    const [first] = await read(dj, id);

    expect((await add(other, id, "Intrus", 0)).status).toBe(404);
    expect((await other.client.call(removeTrack, { params: { id }, query: { itemId: first.id } })).status).toBe(404);
    expect(summary(await read(dj, id))).toEqual(["0 A", "1 B"]);
  });
});
