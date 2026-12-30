/** Page où revenir après la connexion : seulement une page du site, jamais une adresse extérieure. */
export function safePath(path: string | null, fallback = "/"): string {
  return path && /^\/(?![/\\])/.test(path) ? path : fallback;
}
