import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const copy = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock("@vercel/blob", () => ({ copy, del: vi.fn(), head: vi.fn(), put: vi.fn(), issueSignedToken: vi.fn(), presignUrl: vi.fn() }));

import { copyToNewAddress, locateStoredFile, readObjectStart } from "@/lib/storage";

const BASE = "https://magasin.public.blob.vercel-storage.com";
const KEY = `mixes/2026/12/${"a".repeat(32)}.mp3`;

beforeEach(() => vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_magasin_test"));
afterEach(() => vi.unstubAllEnvs());

test("sur Vercel Blob, la copie reçoit une nouvelle adresse aléatoire du même dossier", async () => {
  const moved = await copyToNewAddress(`${BASE}/${KEY}`);
  expect(moved?.key).toMatch(/^mixes\/\d{4}\/\d{2}\/[a-f0-9]{32}\.mp3$/);
  expect(moved?.key).not.toBe(KEY);
  expect(moved?.url).toBe(`${BASE}/${moved?.key}`);
  expect(copy).toHaveBeenCalledWith(`${BASE}/${KEY}`, moved?.key, expect.objectContaining({ access: "public", addRandomSuffix: false }));
});

test("un fichier qui n'est pas chez nous n'est pas copié", async () => {
  expect(await copyToNewAddress("https://example.test/mix.mp3")).toBeNull();
  expect(copy).not.toHaveBeenCalled();
});

describe("lecture du début d'un fichier en ligne", () => {
  const answer = (body: BodyInit | null, status: number) => {
    const fetchMock = vi.fn(async () => new Response(body, { status }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };
  afterEach(() => vi.unstubAllGlobals());

  test("ne demande que les premiers octets", async () => {
    const fetchMock = answer("son", 206);
    expect(Buffer.from((await readObjectStart(KEY, 16))!).toString()).toBe("son");
    expect(fetchMock).toHaveBeenCalledWith(`${BASE}/${KEY}`, expect.objectContaining({ headers: { Range: "bytes=0-15" } }));
  });

  test("s'arrête à la limite même si le serveur envoie tout", async () => {
    answer("x".repeat(1000), 200);
    expect((await readObjectStart(KEY, 16))?.length).toBe(16);
  });

  test("distingue fichier absent, fichier vide et panne", async () => {
    answer(null, 404);
    expect(await readObjectStart(KEY, 16)).toBeNull();
    answer(null, 416);
    expect((await readObjectStart(KEY, 16))?.length).toBe(0);
    answer(null, 503);
    await expect(readObjectStart(KEY, 16)).rejects.toThrow("503");
  });
});

test("une adresse déguisée vers notre stockage est repérée", () => {
  expect(locateStoredFile(`${BASE}/${KEY}`)).toEqual({ key: KEY });
  expect(locateStoredFile("https://images.unsplash.com/photo")).toBe("external");
  const disguised = [`${BASE}/${KEY}?x`, `${BASE}/${KEY}#x`, `${BASE}/./${KEY}`, `${BASE}/${KEY}`.replace("magasin", "MAGASIN"), `${BASE}/${KEY.replace("mixes", "%6dixes")}`];
  for (const url of disguised) expect(locateStoredFile(url)).toBe("invalid");
});
