import { after } from "next/server";
import { recordError } from "./errors";

/** Next journalise lui-même les erreurs qu'il transmet à onRequestError : ne pas les compter deux fois. */
const seen = new WeakSet<Error>();

function describe(args: unknown[]): { message: string; error?: Error } | null {
  const error = args.find((arg): arg is Error => arg instanceof Error);
  const label = typeof args[0] === "string" ? args[0] : "";
  if (error) return { message: `${label} ${error.message || error.name}`.trim(), error };
  // Convention du projet : « [route] message » signale une erreur sans exception
  return label.startsWith("[") ? { message: label } : null;
}

/** Enregistre après la réponse, pour ne pas la retarder ; hors requête, tout de suite. */
function runLater(task: () => Promise<void>): void {
  try {
    after(task);
  } catch {
    void task();
  }
}

/**
 * Toutes les routes signalent leurs échecs par console.error("[route]", err).
 * S'y brancher couvre l'API entière, y compris les routes à venir.
 */
export function captureConsoleErrors(): void {
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    original(...args);
    const found = describe(args);
    if (!found || (found.error && seen.has(found.error))) return;
    if (found.error) seen.add(found.error);
    runLater(() => recordError({ source: "SERVER", message: found.message, stack: found.error?.stack }));
  };
}

export async function captureRequestError(error: unknown, path: string): Promise<void> {
  if (error instanceof Error) {
    if (seen.has(error)) return;
    seen.add(error);
  }
  await recordError({
    source: "SERVER",
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : null,
    path,
  });
}
