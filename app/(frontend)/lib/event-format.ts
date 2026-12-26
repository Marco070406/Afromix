import type { EventItem } from "@/types/api";
import { countryName } from "@/app/(frontend)/lib/utils";

type Lang = "fr" | "en";
const ISO_COUNTRY = /^[A-Z]{2}$/;

const locale = (lang: Lang): string => (lang === "fr" ? "fr-FR" : "en-GB");

/** Salle, ville et pays ; le pays est saisi librement ou sous forme de code à deux lettres. */
export function eventPlace(event: EventItem, lang: Lang): string {
  const country = event.country && ISO_COUNTRY.test(event.country) ? countryName(event.country, lang) : event.country;
  return [event.venue, event.city, country].filter(Boolean).join(", ");
}

export interface EventDateParts {
  day: string;
  month: string;
  weekday: string;
  time: string;
  /** Date complète, pour les lecteurs d'écran et la page de détail */
  full: string;
}

export function eventDateParts(iso: string, lang: Lang): EventDateParts {
  const date = new Date(iso);
  const format = (options: Intl.DateTimeFormatOptions) => date.toLocaleString(locale(lang), options);
  return {
    day: String(date.getDate()),
    month: format({ month: "short" }).replace(".", ""),
    weekday: format({ weekday: "long" }),
    time: format({ hour: "2-digit", minute: "2-digit" }),
    full: format({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  };
}

/** Fin de l'événement, par exemple « 12 juil., 04:00 ». */
export function eventEndText(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleString(locale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
