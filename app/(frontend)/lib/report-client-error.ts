const MAX_PER_PAGE_LOAD = 5;
/** Bruit sans rapport avec le site : scripts d'autres domaines, extensions, redimensionnement. */
const IGNORED = /^Script error|ResizeObserver loop|extension:\/\//;

let sent = 0;

/** Transmet une erreur du navigateur à l'administration. Silencieux en cas d'échec. */
export function reportClientError(error: unknown): void {
  if (process.env.NODE_ENV !== "production" || sent >= MAX_PER_PAGE_LOAD) return;
  const message = error instanceof Error ? error.message || error.name : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  if (IGNORED.test(message) || (stack && IGNORED.test(stack))) return;
  sent += 1;
  void fetch("/api/v1/errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: message.slice(0, 1000),
      stack: stack?.slice(0, 5000),
      path: window.location.pathname.slice(0, 500),
    }),
    keepalive: true,
  }).catch(() => {});
}
