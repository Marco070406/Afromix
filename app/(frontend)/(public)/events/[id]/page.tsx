"use client";

import { isPastEvent } from "@/lib/event-time";
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import { eventsApi } from "@/app/(frontend)/lib/api/events";
import { eventDateParts } from "@/app/(frontend)/lib/event-format";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { EventInfo, EventPoster, EventStatusBadge, RejectionNotice, TicketLink } from "@/app/(frontend)/components/events/event-info";

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { language, tr } = useI18n();

  const { data: eventData, isLoading, isError } = useQuery({
    queryKey: ["event", id],
    queryFn: () => eventsApi.getById(id),
    enabled: !!id,
  });
  const event = eventData?.data;

  if (isLoading) {
    return (
      <div className="page grid gap-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="space-y-5"><Skeleton className="h-24 w-32" /><Skeleton className="h-20 w-full" /><Skeleton className="h-40 w-full" /></div>
        <Skeleton className="aspect-[4/5] w-full" />
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="page">
        <EmptyState
          title={tr("Événement introuvable", "Event not found")}
          description={tr("Il n'existe plus, ou il attend encore sa validation.", "It no longer exists, or it is still awaiting approval.")}
          action={{ label: tr("Voir tous les événements", "See all events"), onClick: () => router.push("/events") }}
        />
      </div>
    );
  }

  const date = eventDateParts(event.startAt, language);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: event.title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tr("Lien copié", "Link copied"));
    } catch {
      toast.error(tr("Impossible de copier le lien", "Could not copy the link"));
    }
  };

  return (
    <div className="page">
      <Link href="/events" className="mb-6 inline-flex h-11 items-center gap-2 text-sm font-medium text-muted hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        {tr("Tous les événements", "All events")}
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-14">
        <div className="min-w-0">
          <p aria-hidden className="flex items-end gap-3 text-gold">
            <span className="type-poster text-7xl tabular-nums sm:text-9xl">{date.day}</span>
            <span className="type-poster pb-1 text-4xl first-letter:uppercase sm:text-6xl">{date.month}</span>
          </p>
          <h1 className="type-poster mt-3 break-words text-5xl text-white sm:text-7xl">{event.title}</h1>
          {event.status !== "APPROVED" && <div className="mt-5"><EventStatusBadge status={event.status} /></div>}
          <div className="mb-10 mt-7 flex flex-wrap gap-2">
            {event.ticketUrl && !isPastEvent(event) && <TicketLink url={event.ticketUrl} />}
            <Button variant="secondary" size="lg" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              {tr("Partager", "Share")}
            </Button>
          </div>
          {event.status === "REJECTED" && event.rejectionReason && (
            <div className="mb-8"><RejectionNotice reason={event.rejectionReason} /></div>
          )}
          <EventInfo event={event} />
        </div>
        <EventPoster
          event={event}
          priority
          sizes="(max-width: 1024px) 100vw, 448px"
          className="aspect-[4/3] w-full rounded-3xl max-lg:order-first lg:aspect-[4/5]"
        />
      </div>
    </div>
  );
}
