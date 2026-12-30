"use client";

import { isPastEvent } from "@/lib/event-time";
import { useState } from "react";
import { Share2, Trash2 } from "lucide-react";
import { eventsApi } from "@/app/(frontend)/lib/api/events";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { EventItem } from "@/types/api";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { EventInfo, EventPoster, EventStatusBadge, RejectionNotice, TicketLink } from "@/app/(frontend)/components/events/event-info";

interface EventDetailModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete?: (id: string, title: string) => void;
}

export function EventDetailModal({ event, isOpen, onClose, onDelete }: EventDetailModalProps) {
  const { user, isAdmin } = useAuth();
  const { language, tr } = useI18n();
  const queryClient = useQueryClient();

  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const moderateMutation = useMutation({
    mutationFn: (data: { action: "APPROVE" } | { action: "REJECT"; reason: string }) => {
      if (!event) throw new Error("No event");
      return eventsApi.moderate(event.id, data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      const status = res.data?.status;
      if (status === "APPROVED") {
        toast.success(
          language === "fr" ? "Événement validé et publié !" : "Event approved and published!"
        );
      } else {
        toast.success(
          language === "fr" ? "Événement rejeté. Notification et email envoyés." : "Event rejected. Creator notified."
        );
      }
      setIsRejecting(false);
      setRejectReason("");
      onClose();
    },
    onError: (err: Error) => {
      toast.error(err?.message || tr("Erreur lors de la modération", "Moderation failed"));
    },
  });

  if (!isOpen || !event) return null;

  const isOwner = user && event.createdById === user.id;

  const handleShare = () => {
    const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/events/${event.id}` : "";
    if (navigator.share) {
      navigator.share({ title: event.title, url: shareUrl }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success(language === "fr" ? "Lien copié dans le presse-papier" : "Link copied to clipboard");
    }
  };

  const handleApprove = () => {
    if (confirm(language === "fr" ? "Valider cet événement et le rendre visible sur la plateforme ?" : "Approve and publish this event?")) {
      moderateMutation.mutate({ action: "APPROVE" });
    }
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      toast.error(language === "fr" ? "Veuillez indiquer un motif de refus" : "Please provide a rejection reason");
      return;
    }
    moderateMutation.mutate({ action: "REJECT", reason: rejectReason.trim() });
  };

  return (
    <Modal
      title={event.title}
      onClose={onClose}
      size="lg"
      media={<EventPoster event={event} priority sizes="(max-width: 640px) 100vw, 768px" className="aspect-[16/9] w-full sm:aspect-[2/1]" />}
    >
      <div className="space-y-7">
        {(isAdmin || isOwner) && <EventStatusBadge status={event.status} />}
        {event.status === "REJECTED" && event.rejectionReason && (isOwner || isAdmin) && (
          <RejectionNotice reason={event.rejectionReason} />
        )}

        {isAdmin && event.status === "PENDING" && (
          <section className="space-y-4 rounded-2xl bg-surface-2 p-4 sm:p-5">
            <div>
              <h3 className="text-lg font-bold">{tr("Modération", "Moderation")}</h3>
              {event.createdBy?.email && (
                <p className="break-all text-sm text-muted">{tr("Créé par", "Created by")} {event.createdBy.email}</p>
              )}
            </div>
            {!isRejecting ? (
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleApprove} isLoading={moderateMutation.isPending}>{tr("Approuver et publier", "Approve and publish")}</Button>
                <Button variant="danger" onClick={() => setIsRejecting(true)} disabled={moderateMutation.isPending}>{tr("Refuser", "Reject")}</Button>
              </div>
            ) : (
              <form onSubmit={handleConfirmReject} className="space-y-3">
                <Textarea
                  label={tr("Motif du refus, envoyé au créateur par e-mail et notification", "Rejection reason, sent to the creator by email and notification")}
                  rows={3}
                  required
                  autoFocus
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder={tr("ex. L'affiche est illisible, merci de la remplacer.", "e.g. The poster is unreadable, please replace it.")}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="danger" isLoading={moderateMutation.isPending} disabled={!rejectReason.trim()}>
                    {tr("Confirmer le refus", "Confirm rejection")}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setIsRejecting(false)}>{tr("Annuler", "Cancel")}</Button>
                </div>
              </form>
            )}
          </section>
        )}

        <EventInfo event={event} onNavigate={onClose} />

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
          {event.ticketUrl && !isPastEvent(event) && <TicketLink url={event.ticketUrl} />}
          <Button variant="secondary" size="lg" onClick={handleShare}>
            <Share2 className="h-4 w-4" />
            {tr("Partager", "Share")}
          </Button>
          {(isAdmin || isOwner) && onDelete && (
            <Button
              variant="ghost"
              size="lg"
              className="text-red-400 hover:bg-red-500/10 hover:text-red-300 sm:ml-auto"
              onClick={() => {
                onClose();
                onDelete(event.id, event.title);
              }}
            >
              <Trash2 className="h-4 w-4" />
              {tr("Supprimer", "Delete")}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
