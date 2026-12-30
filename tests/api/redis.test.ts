import net from "net";
import { afterEach, expect, test, vi } from "vitest";

const cleanups: (() => void)[] = [];

/** Faux serveur Redis : `reply` répond à chaque commande reçue, null pour ne jamais répondre. */
async function fakeRedis(reply: string | null): Promise<string> {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("data", (data) => {
      const commands = data.toString().match(/^\*\d+\r$/gm)?.length ?? 0;
      if (reply) socket.write(reply.repeat(commands));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  cleanups.push(() => {
    sockets.forEach((socket) => socket.destroy());
    server.close();
  });
  return `redis://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
}

async function loadWith(url: string) {
  vi.stubEnv("REDIS_URL", url);
  vi.resetModules();
  delete (globalThis as { redis?: unknown }).redis;
  const lib = await import("@/lib/redis");
  cleanups.push(() => lib.redis?.disconnect());
  return lib;
}

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("un Redis muet ne bloque pas le site et la limite reste active", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { cacheGet, cacheState, rateLimit } = await loadWith(await fakeRedis(null));
  const start = Date.now();
  expect(await cacheGet("mixes:detail:a")).toBeNull();
  expect((await rateLimit("connexion", 1, 600)).allowed).toBe(true);
  expect((await rateLimit("connexion", 1, 600)).allowed).toBe(false);
  expect(await cacheState()).toBe("panne");
  expect(Date.now() - start).toBeLessThan(6000);
});

test("un Redis qui répond est signalé comme partagé", async () => {
  const { cacheState } = await loadWith(await fakeRedis("+PONG\r\n"));
  expect(await cacheState()).toBe("partagée");
});

test("sans Redis, la mémoire est locale à chaque serveur", async () => {
  const { cacheState } = await loadWith("");
  expect(await cacheState()).toBe("locale");
});
