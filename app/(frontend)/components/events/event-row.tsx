"use client";

import Link from "next/link";
import { ArrowUpRight, Loader2, Trash2 } from "lucide-react";
import { isPastEvent } from "@/lib/event-time";
import type { EventItem } from "@/types/api";
import { EventPoster, EventStatusBadge } from "@/app/(frontend)/components/events/event-info";
import { eventDateParts, eventPlace } from "@/app/(frontend)/lib/event-format";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface EventRowProps {
  event: EventItem;
  /** Le modérateur voit « Modérer » sur un événement en attente */
  canModerate: boolean;
  canDelete: boolean;
  isDeleting: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

/** Une date de la programmation : le jour en grand, comme sur une affiche de tournée. */
export function EventRow({ event, canModerate, canDelete, isDeleting, onOpen, onDelete }: EventRowProps) {
  const { tr, language } = useI18n();
  const date = eventDateParts(event.startAt, language);
  const place = eventPlace(event, language);

  return (
    <li className="group relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-4 border-t border-line py-6 sm:grid-cols-[8rem_11rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-7">
      <p className="text-white">
        <span className="sr-only">{date.full}</span>
        <span aria-hidden className="type-poster block text-6xl tabular-nums sm:text-8xl">{date.day}</span>
        <span aria-hidden className="mt-1 block text-base font-semibold text-gold first-letter:uppercase sm:text-lg">{date.month}</span>
      </p>

      <EventPoster event={event} sizes="(max-width: 640px) 70vw, 176px" className="col-start-2 mb-4 aspect-[16/10] w-full rounded-2xl sm:col-start-auto sm:mb-0" />

      <div className="col-start-2 min-w-0 sm:col-start-auto">
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-3xl">
          {/* Le bouton couvre toute la ligne ; les autres actions passent au-dessus */}
          <button type="button" onClick={onOpen} className="text-left underline-offset-4 after:absolute after:inset-0 group-hover:underline">
            {event.title}
          </button>
        </h2>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          <span className="first-letter:uppercase">{date.weekday}</span>, <span className="tabular-nums">{date.time}</span>
          {place && <span className="block">{place}</span>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {event.artist && (
            <Link href={`/artists/${event.artist.slug}`} className="relative z-10 py-1 text-sm font-semibold text-white underline-offset-4 hover:underline">
              {event.artist.stageName}
            </Link>
          )}
          {event.status !== "APPROVED" && <EventStatusBadge status={event.status} />}
        </div>
      </div>

      <div className="relative z-10 col-start-2 mt-3 flex items-center gap-2 sm:col-start-auto sm:mt-0">
        {canModerate && event.status === "PENDING" && (
          <button type="button" onClick={onOpen} className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-black active:scale-[0.97]">
            {tr("Modérer", "Review")}
          </button>
        )}
        {event.ticketUrl && !isPastEvent(event) && (
          <a
            href={event.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line-strong px-5 text-sm font-semibold text-white hover:border-white/40 hover:bg-white/[0.06] active:scale-[0.97]"
          >
            {tr("Billets", "Tickets")}
            <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            aria-label={tr(`Supprimer ${event.title}`, `Delete ${event.title}`)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-subtle hover:bg-red-500/10 hover:text-red-400"
          >
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        )}
      </div>
    </li>
  );
}
