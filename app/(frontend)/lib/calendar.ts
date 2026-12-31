/** Jour au format des champs de date HTML, « 2027-01-31 » : se compare avec < et >. */
export type DayKey = string;

const pad = (n: number): string => String(n).padStart(2, "0");

export function toDayKey(date: Date): DayKey {
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Midi, heure locale : un changement d'heure ne fait jamais glisser d'un jour. */
export function dayToDate(day: DayKey): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: DayKey, count: number): DayKey {
  const date = dayToDate(day);
  return toDayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + count, 12));
}

/** Même jour, `count` mois plus loin ; le 31 janvier devient le dernier jour de février. */
export function addMonths(day: DayKey, count: number): DayKey {
  const date = dayToDate(day);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + count + 1, 0, 12).getDate();
  return toDayKey(new Date(date.getFullYear(), date.getMonth() + count, Math.min(date.getDate(), lastDay), 12));
}

export const sameMonth = (a: DayKey, b: DayKey): boolean => a.slice(0, 7) === b.slice(0, 7);

/** Semaines du lundi au dimanche couvrant le mois du jour donné, débords des mois voisins compris. */
export function monthWeeks(day: DayKey): DayKey[][] {
  const first = `${day.slice(0, 7)}-01`;
  const offset = (dayToDate(first).getDay() + 6) % 7;
  const start = addDays(first, -offset);
  const daysInMonth = Number(addDays(addMonths(first, 1), -1).slice(8));
  const weekCount = Math.ceil((offset + daysInMonth) / 7);
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => addDays(start, week * 7 + weekday)));
}
