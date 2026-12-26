"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Calendar } from "lucide-react";
import { EventDetailModal } from "@/app/(frontend)/components/events/event-detail-modal";
import { EventStatusBadge } from "@/app/(frontend)/components/events/event-info";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { eventsApi } from "@/app/(frontend)/lib/api/events";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import type { EventItem } from "@/types/api";

type EventFilter = "PENDING" | "APPROVED" | "REJECTED" | "ALL";

export function AdminEventsPanel() {
  const { tr, language } = useI18n();
  const [status, setStatus] = useState<EventFilter>("PENDING");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-events", status],
    queryFn: () => eventsApi.list({ status }),
  });
  const events = data?.data ?? [];
  const filters: Array<{ id: EventFilter; label: string }> = [
    { id: "PENDING", label: tr("À valider", "Awaiting approval") },
    { id: "APPROVED", label: tr("Validés", "Approved") },
    { id: "REJECTED", label: tr("Refusés", "Rejected") },
    { id: "ALL", label: tr("Tous", "All") },
  ];
  const formatDate = (value: string) =>
    new Date(value).toLocaleString(language === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div>
      <ChipRow label={tr("Filtrer les événements", "Filter events")} className="mb-6">
        {filters.map((f) => <Chip key={f.id} selected={status === f.id} onClick={() => setStatus(f.id)}>{f.label}</Chip>)}
      </ChipRow>
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : events.length > 0 ? (
        <ul className="border-b border-line">
          {events.map((event) => {
            const organizer = event.artist?.stageName ?? event.createdBy?.email;
            return (
              <li key={event.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-4">
                <span aria-hidden className="relative flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-3">
                  {event.coverUrl
                    ? <Image src={event.coverUrl} alt="" fill sizes="64px" className="object-cover" />
                    : <Calendar className="h-5 w-5 text-subtle" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-bold text-white">{event.title}</h2>
                  <p className="text-sm text-muted">{formatDate(event.startAt)}{event.city && `, ${event.city}`}</p>
                  {organizer && <p className="truncate text-sm text-muted">{tr("Proposé par", "Submitted by")} {organizer}</p>}
                </div>
                <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between">
                  <EventStatusBadge status={event.status} />
                  <Button size="sm" variant="secondary" onClick={() => setSelected(event)}>{tr("Examiner", "Review")}</Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={status === "PENDING" ? tr("Rien à valider", "Nothing to approve") : tr("Aucun événement ici", "No events here")} />
      )}
      <EventDetailModal event={selected} isOpen={!!selected} onClose={() => setSelected(null)} />
    </div>
  );
}
