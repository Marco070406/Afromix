"use client";

import Image from "next/image";
import Link from "next/link";
import { Calendar, ExternalLink, Ticket } from "lucide-react";
import type { EventItem } from "@/types/api";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { eventDateParts, eventEndText, eventPlace } from "@/app/(frontend)/lib/event-format";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

/** Affiche de l'événement, ou un fond neutre s'il n'en a pas. */
export function EventPoster({ event, sizes, priority, className }: { event: EventItem; sizes: string; priority?: boolean; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-surface-3", className)}>
      {event.coverUrl ? (
        <Image src={event.coverUrl} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center"><Calendar className="h-8 w-8 text-subtle" /></span>
      )}
    </span>
  );
}

const STATUS = {
  PENDING: { fr: "En attente de validation", en: "Pending review", className: "bg-gold/15 text-gold" },
  REJECTED: { fr: "Refusé", en: "Rejected", className: "bg-red-500/15 text-red-300" },
  APPROVED: { fr: "En ligne", en: "Live", className: "bg-emerald-500/15 text-emerald-300" },
} as const;

export function EventStatusBadge({ status }: { status: EventItem["status"] }) {
  const { tr } = useI18n();
  const info = STATUS[status];
  return <span className={cn("inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold", info.className)}>{tr(info.fr, info.en)}</span>;
}

export function TicketLink({ url, className }: { url: string; className?: string }) {
  const { tr } = useI18n();
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-gradient px-6 text-base font-semibold text-white active:scale-[0.97]", className)}
    >
      <Ticket className="h-5 w-5" />
      {tr("Prendre un billet", "Get tickets")}
    </a>
  );
}

export function RejectionNotice({ reason }: { reason: string }) {
  const { tr } = useI18n();
  return (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/[0.07] p-4 text-sm">
      <p className="font-semibold text-red-300">{tr("Motif du refus", "Rejection reason")}</p>
      <p className="mt-1 whitespace-pre-wrap text-zinc-200">{reason}</p>
    </div>
  );
}

/** Date, lieu, DJ et description : contenu commun à la fenêtre et à la page d'un événement. */
export function EventInfo({ event, onNavigate }: { event: EventItem; onNavigate?: () => void }) {
  const { tr, language } = useI18n();
  const date = eventDateParts(event.startAt, language);
  const place = eventPlace(event, language);
  return (
    <div className="space-y-7">
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted">{tr("Date", "Date")}</dt>
          <dd className="mt-0.5 text-base font-semibold text-white first-letter:uppercase">{date.full}</dd>
          <dd className="text-sm text-zinc-200 tabular-nums">
            {date.time}
            {event.endAt && tr(`, jusqu'au ${eventEndText(event.endAt, language)}`, `, until ${eventEndText(event.endAt, language)}`)}
          </dd>
        </div>
        {place && (
          <div>
            <dt className="text-sm text-muted">{tr("Lieu", "Venue")}</dt>
            <dd className="mt-0.5 text-base font-semibold text-white">{place}</dd>
            {event.city && (
              <dd>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(place)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 py-1 text-sm text-purple-300 underline underline-offset-4 hover:text-white"
                >
                  {tr("Voir sur la carte", "View on map")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </dd>
            )}
          </div>
        )}
      </dl>

      {event.artist ? (
        <Link href={`/artists/${event.artist.slug}`} onClick={onNavigate} className="group flex items-center gap-4 border-y border-line py-4">
          <Avatar src={event.artist.avatarUrl} name={event.artist.stageName} size={56} className="h-14 w-14 text-xl" />
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold text-white underline-offset-4 group-hover:underline">{event.artist.stageName}</span>
            {event.artist.bio && <span className="line-clamp-1 text-sm text-muted">{event.artist.bio}</span>}
          </span>
        </Link>
      ) : event.createdBy?.profile?.displayName ? (
        <p className="border-y border-line py-4 text-sm text-muted">
          {tr("Organisé par", "Organised by")} <span className="font-semibold text-white">{event.createdBy.profile.displayName}</span>
        </p>
      ) : null}

      {event.description && (
        <p className="max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-zinc-200">{event.description}</p>
      )}
    </div>
  );
}
