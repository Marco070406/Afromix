"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Calendar, Plus } from "lucide-react";
import { eventsApi } from "@/app/(frontend)/lib/api/events";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { CreateEventModal } from "@/app/(frontend)/components/events/create-event-modal";
import { EventDetailModal } from "@/app/(frontend)/components/events/event-detail-modal";
import { EventRow } from "@/app/(frontend)/components/events/event-row";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { countryName } from "@/app/(frontend)/lib/utils";
import { toast } from "sonner";
import type { EventItem } from "@/types/api";

export default function EventsPage() {
  const { t, language, tr } = useI18n();
  const { user, isArtist, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [selectedCountry, setSelectedCountry] = useState<string>("ALL");
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const canCreate = isArtist || isAdmin;

  const { data: eventsData, isLoading, isError, refetch } = useQuery({
    queryKey: ["events", when, adminStatusFilter],
    queryFn: () => eventsApi.list(isAdmin ? { when, status: adminStatusFilter } : { when }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.delete(id),
    onSuccess: () => {
      toast.success(
        language === "fr" ? "Événement supprimé avec succès" : "Event deleted successfully"
      );
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setDeletingId(null);
      if (selectedEvent?.id === deletingId) {
        setIsDetailOpen(false);
        setSelectedEvent(null);
      }
    },
    onError: () => {
      toast.error(
        language === "fr" ? "Erreur lors de la suppression" : "Failed to delete event"
      );
      setDeletingId(null);
    },
  });

  const handleDelete = (id: string, title: string) => {
    const confirmMsg =
      language === "fr"
        ? `Êtes-vous sûr de vouloir supprimer l'événement "${title}" ?`
        : `Are you sure you want to delete "${title}"?`;
    if (confirm(confirmMsg)) {
      setDeletingId(id);
      deleteMutation.mutate(id);
    }
  };

  const handleOpenDetail = (evt: EventItem) => {
    setSelectedEvent(evt);
    setIsDetailOpen(true);
  };

  const events = eventsData?.data ?? [];

  // Count pending for admin badge
  const pendingCount = events.filter((e) => e.status === "PENDING").length;

  const countries = ["ALL", ...new Set(events.flatMap((e) => (e.country ? [e.country] : [])))];

  const filteredEvents =
    selectedCountry === "ALL"
      ? events
      : events.filter((e) => e.country === selectedCountry);

  const adminFilters = [
    { id: "ALL", label: tr("Tous", "All") },
    { id: "PENDING", label: tr("En attente", "Pending"), count: pendingCount },
    { id: "APPROVED", label: tr("En ligne", "Live") },
    { id: "REJECTED", label: tr("Refusés", "Rejected") },
  ];
  const createButton = canCreate && (
    <Button onClick={() => setIsCreateOpen(true)}>
      <Plus className="h-5 w-5" />
      {tr("Créer un événement", "Create an event")}
    </Button>
  );

  return (
    <div className="page">
      <PageHeader
        title={t("nav.events")}
        description={tr(
          "Les dates des DJ d'AfroMix : clubs, festivals et concerts.",
          "Dates from AfroMix DJs: clubs, festivals and concerts."
        )}
        actions={createButton}
      />

      <Tabs
        label={tr("Période", "Period")}
        className="mb-6"
        tabs={[
          { id: "upcoming", label: tr("À venir", "Upcoming") },
          { id: "past", label: tr("Passés", "Past") },
        ]}
        active={when}
        onChange={(next) => {
          setWhen(next);
          setSelectedCountry("ALL");
        }}
      />

      {isAdmin && (
        <ChipRow label={tr("Modération", "Moderation")} className="mb-6">
          {adminFilters.map((f) => (
            <Chip key={f.id} selected={adminStatusFilter === f.id} onClick={() => setAdminStatusFilter(f.id)}>
              {f.label}{f.count ? ` (${f.count})` : ""}
            </Chip>
          ))}
        </ChipRow>
      )}

      {countries.length > 2 && (
        <ChipRow label={tr("Pays", "Country")} className="mb-6">
          {countries.map((c) => (
            <Chip key={c} selected={selectedCountry === c} onClick={() => setSelectedCountry(c)}>
              {c === "ALL" ? tr("Tous les pays", "All countries") : c.length === 2 ? countryName(c, language) : c}
            </Chip>
          ))}
        </ChipRow>
      )}

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={when === "past" ? tr("Aucun événement passé", "No past events") : tr("Aucune date à venir", "No upcoming dates")}
          description={when === "past" ? undefined : tr("Revenez bientôt pour les prochaines soirées.", "Check back soon for upcoming nights.")}
          action={canCreate && when === "upcoming" ? { label: tr("Créer un événement", "Create an event"), onClick: () => setIsCreateOpen(true) } : undefined}
        />
      ) : (
        <ul className="border-b border-line">
          {filteredEvents.map((evt) => (
            <EventRow
              key={evt.id}
              event={evt}
              canModerate={isAdmin}
              canDelete={isAdmin || (!!user && evt.createdById === user.id)}
              isDeleting={deletingId === evt.id}
              onOpen={() => handleOpenDetail(evt)}
              onDelete={() => handleDelete(evt.id, evt.title)}
            />
          ))}
        </ul>
      )}

      <CreateEventModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <EventDetailModal
        event={selectedEvent}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedEvent(null);
        }}
        onDelete={handleDelete}
      />
    </div>
  );
}
