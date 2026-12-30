import { afterEach, beforeEach, expect, test, vi } from "vitest";

const copy = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock("@vercel/blob", () => ({ copy, del: vi.fn(), head: vi.fn(), put: vi.fn(), issueSignedToken: vi.fn(), presignUrl: vi.fn() }));

import { copyToNewAddress } from "@/lib/storage";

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
