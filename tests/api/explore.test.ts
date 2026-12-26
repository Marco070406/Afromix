import { beforeAll, describe, expect, test } from "vitest";
import { GET as listArtists } from "@/app/(backend)/api/v1/artists/route";
import { GET as listMixes } from "@/app/(backend)/api/v1/mixes/route";
import { GET as search } from "@/app/(backend)/api/v1/search/route";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj, createPublishedMix, type TestDj } from "../helpers/factories";

const visitor = new TestClient();

async function createLocalDj(city: string, country: string, mix: { title: string; tags?: string[]; description?: string }) {
  const dj = await createDj();
  await prisma.artistProfile.update({ where: { id: dj.artistId }, data: { city, country, genres: ["AMAPIANO"] } });
  const { id } = await createPublishedMix(dj);
  await prisma.mix.update({ where: { id }, data: { genre: "AMAPIANO", ...mix } });
  return dj;
}

const titles = (items: { title: string }[]) => items.map((item) => item.title).sort();
const slugs = (items: { slug: string }[]) => items.map((item) => item.slug).sort();
const slugsOf = (...djs: TestDj[]) => slugs(djs);

describe("filtres d'Explorer", () => {
  let capeTown: TestDj, johannesburg: TestDj, lagos: TestDj;

  const mixesFor = async (query: Record<string, string>) => titles((await visitor.call(listMixes, { query })).data);
  const artistsFor = async (query: Record<string, string>) => slugs((await visitor.call(listArtists, { query })).data);

  beforeAll(async () => {
    capeTown = await createLocalDj("Cape Town", "ZA", { title: "Session Cap", tags: ["deep amapiano"] });
    johannesburg = await createLocalDj("johannesburg", "ZA", { title: "Session Joburg", description: "Une heure de Deep Amapiano." });
    lagos = await createLocalDj("Lagos", "NG", { title: "Session Lagos", tags: ["Tech Amapiano"] });
    const suspended = await createLocalDj("Lagos", "NG", { title: "Session retirée", tags: ["Tech Amapiano"] });
    await prisma.user.update({ where: { id: suspended.id }, data: { deletedAt: new Date() } });
  });

  test("la ville filtre les mixes et les DJ", async () => {
    expect(await mixesFor({ city: "Johannesburg" })).toEqual(["Session Joburg"]);
    expect(await artistsFor({ city: "Johannesburg" })).toEqual(slugsOf(johannesburg));
    expect(await mixesFor({ city: "Cape Town", country: "ZA" })).toEqual(["Session Cap"]);
    expect(await mixesFor({ city: "Cape Town", country: "NG" })).toEqual([]);
  });

  test("le sous-genre filtre les mixes et les DJ", async () => {
    const query = { genre: "AMAPIANO", subGenre: "Deep Amapiano" };
    expect(await mixesFor(query)).toEqual(["Session Cap", "Session Joburg"]);
    expect(await artistsFor(query)).toEqual(slugsOf(capeTown, johannesburg));
    expect(await mixesFor({ ...query, city: "Cape Town" })).toEqual(["Session Cap"]);
    expect(await mixesFor({ ...query, q: "Joburg" })).toEqual(["Session Joburg"]);
  });

  test("la recherche de texte tient compte du sous-genre", async () => {
    const { data } = await visitor.call(search, { query: { q: "Session", subGenre: "Deep Amapiano" } });
    expect(titles(data.mixes)).toEqual(["Session Cap", "Session Joburg"]);
  });

  test("un DJ suspendu reste caché quand on filtre par lieu", async () => {
    expect(await mixesFor({ country: "NG" })).toEqual(["Session Lagos"]);
    expect(await artistsFor({ city: "Lagos", subGenre: "Tech Amapiano" })).toEqual(slugsOf(lagos));
    const { data } = await visitor.call(search, { query: { q: "Session", country: "NG" } });
    expect(titles(data.mixes)).toEqual(["Session Lagos"]);
  });
});
