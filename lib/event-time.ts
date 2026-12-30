/** Sans heure de fin, une soirée reste « à venir » le temps d'une nuit. */
export const EVENT_DEFAULT_DURATION_MS = 12 * 60 * 60 * 1000;

export function isPastEvent(event: { startAt: string; endAt?: string | null }, now = Date.now()): boolean {
  const end = event.endAt ? Date.parse(event.endAt) : Date.parse(event.startAt) + EVENT_DEFAULT_DURATION_MS;
  return end < now;
}
