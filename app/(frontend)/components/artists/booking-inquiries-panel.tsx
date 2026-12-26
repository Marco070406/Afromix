"use client";

import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EVENT_TYPES } from "@/app/(frontend)/components/artists/booking-inquiry-modal";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button, buttonVariants } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { artistsApi, type BookingInquiry, type BookingStatus } from "@/app/(frontend)/lib/api/artists";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

const MAX_REPLY_LENGTH = 1000;

type Tr = (fr: string, en: string) => string;
type Filter = "TODO" | "ACCEPTED" | "DECLINED" | "ALL";
type Decision = "ACCEPTED" | "DECLINED";

const isTodo = (status: BookingStatus) => status === "PENDING" || status === "READ";

export function eventTypeLabel(type: string, language: string): string {
  const t = EVENT_TYPES.find((e) => e.id === type);
  return t ? (language === "fr" ? t.labelFr : t.labelEn) : type;
}

/** Statut d'une demande, formulé pour le DJ ou pour l'organisateur. */
export function BookingStatusBadge({ status, perspective, tr }: { status: BookingStatus; perspective: "dj" | "sender"; tr: Tr }) {
  const styles: Record<BookingStatus, { label: string; dot: string }> = {
    PENDING: { label: perspective === "dj" ? tr("Nouvelle", "New") : tr("Envoyée", "Sent"), dot: "bg-gold" },
    READ: { label: perspective === "dj" ? tr("À traiter", "To handle") : tr("Vue par le DJ", "Seen by the DJ"), dot: "bg-brand" },
    ACCEPTED: { label: tr("Acceptée", "Accepted"), dot: "bg-emerald-400" },
    DECLINED: { label: tr("Déclinée", "Declined"), dot: "bg-zinc-500" },
  };
  const { label, dot } = styles[status];
  return (
    <span className="inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-white">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", dot)} />
      {label}
    </span>
  );
}

/** Onglet « Demandes reçues » du profil DJ : tri, lecture, acceptation ou refus avec message. */
export function BookingInquiriesPanel({ inquiries, isLoading }: { inquiries: BookingInquiry[]; isLoading: boolean }) {
  const { tr } = useI18n();
  const [filter, setFilter] = useState<Filter>("TODO");

  const counts: Record<Filter, number> = {
    TODO: inquiries.filter((i) => isTodo(i.status)).length,
    ACCEPTED: inquiries.filter((i) => i.status === "ACCEPTED").length,
    DECLINED: inquiries.filter((i) => i.status === "DECLINED").length,
    ALL: inquiries.length,
  };
  const visible = inquiries.filter((i) =>
    filter === "ALL" ? true : filter === "TODO" ? isTodo(i.status) : i.status === filter
  );
  const filters: { id: Filter; label: string }[] = [
    { id: "TODO", label: tr("À traiter", "To handle") },
    { id: "ACCEPTED", label: tr("Acceptées", "Accepted") },
    { id: "DECLINED", label: tr("Déclinées", "Declined") },
    { id: "ALL", label: tr("Toutes", "All") },
  ];

  return (
    <div className="pt-8">
      <p className="mb-5 max-w-[60ch] text-sm text-muted">
        {tr(
          "Acceptez ou déclinez chaque demande : l'organisateur est prévenu par e-mail, avec votre message.",
          "Accept or decline each request: the promoter is notified by email, with your message."
        )}
      </p>
      <ChipRow label={tr("Filtrer les demandes", "Filter requests")} className="mb-6">
        {filters.map((f) => (
          <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label} <span className="tabular-nums opacity-70">{counts[f.id]}</span>
          </Chip>
        ))}
      </ChipRow>
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={inquiries.length === 0 ? tr("Aucune demande pour l'instant", "No requests yet") : tr("Aucune demande ici", "No requests here")}
          description={inquiries.length === 0 ? tr("Partagez votre page publique avec les clubs et organisateurs.", "Share your public page with clubs and promoters.") : undefined}
        />
      ) : (
        <ul className="border-b border-line">{visible.map((inq) => <InquiryCard key={inq.id} inquiry={inq} />)}</ul>
      )}
    </div>
  );
}

function InquiryCard({ inquiry: inq }: { inquiry: BookingInquiry }) {
  const { language, tr } = useI18n();
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [reply, setReply] = useState("");
  const replyId = useId();

  const mutation = useMutation({
    mutationFn: (input: { status: BookingStatus; reply?: string }) => artistsApi.updateInquiry(inq.id, input),
    onSuccess: (res, input) => {
      queryClient.invalidateQueries({ queryKey: ["my-booking-inquiries"] });
      setDecision(null);
      setReply("");
      if (input.status === "ACCEPTED" || input.status === "DECLINED") {
        toast.success(
          res.data.notified
            ? tr("Réponse envoyée à l'organisateur", "Reply sent to the organiser")
            : tr("Décision enregistrée", "Decision saved")
        );
      }
    },
    onError: (err: Error) => toast.error(err.message || tr("Impossible de mettre à jour la demande", "Could not update the inquiry")),
  });

  const locale = language === "fr" ? "fr-FR" : "en-US";
  const eventDate = inq.eventDate
    ? new Date(inq.eventDate).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })
    : null;
  const receivedAt = new Date(inq.createdAt).toLocaleDateString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const busy = mutation.isPending;

  const details = [
    { label: tr("Événement", "Event"), value: eventTypeLabel(inq.eventType, language) },
    { label: tr("Date", "Date"), value: eventDate },
    { label: tr("Ville", "City"), value: inq.eventCity },
    { label: "Budget", value: inq.budget },
  ].filter((d) => d.value);

  return (
    <li className="border-t border-line py-6">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <Avatar src={inq.sender?.profile?.avatarUrl} name={inq.senderName} size={48} className="h-12 w-12 text-base" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold text-white">{inq.senderName}</h3>
          <p className="text-sm text-muted">{tr("Reçue le", "Received")} {receivedAt}</p>
        </div>
        <BookingStatusBadge status={inq.status} perspective="dj" tr={tr} />
      </div>

      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
        {details.map((d) => (
          <div key={d.label}>
            <dt className="text-sm text-muted">{d.label}</dt>
            <dd className="font-semibold text-white">{d.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-[70ch] whitespace-pre-wrap break-words text-zinc-200">{inq.message}</p>
      <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <a href={`mailto:${inq.senderEmail}`} className="break-all text-white underline decoration-line-strong underline-offset-4 hover:decoration-brand">{inq.senderEmail}</a>
        {inq.senderPhone && <a href={`tel:${inq.senderPhone}`} className="text-white underline decoration-line-strong underline-offset-4 hover:decoration-brand">{inq.senderPhone}</a>}
      </p>

      {decision ? (
        <div className="mt-5 max-w-2xl space-y-3 animate-fade-in">
          <Textarea
            id={replyId}
            label={decision === "ACCEPTED" ? tr("Message pour confirmer (facultatif)", "Confirmation message (optional)") : tr("Message pour décliner (facultatif)", "Decline message (optional)")}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={MAX_REPLY_LENGTH}
            rows={3}
            autoFocus
            placeholder={decision === "ACCEPTED"
              ? tr("Avec plaisir ! Je vous appelle demain pour les détails.", "With pleasure! I'll call you tomorrow to discuss details.")
              : tr("Merci, mais je suis déjà pris à cette date.", "Thank you, but I'm already booked on that date.")}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button isLoading={busy} onClick={() => mutation.mutate({ status: decision, reply: reply.trim() || undefined })}>
              {decision === "ACCEPTED" ? tr("Confirmer l'acceptation", "Confirm acceptance") : tr("Confirmer le refus", "Confirm decline")}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => { setDecision(null); setReply(""); }}>{tr("Annuler", "Cancel")}</Button>
            <span className="text-sm text-muted tabular-nums">{reply.length}/{MAX_REPLY_LENGTH}</span>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {isTodo(inq.status) ? (
            <>
              <Button disabled={busy} onClick={() => setDecision("ACCEPTED")}>{tr("Accepter", "Accept")}</Button>
              <Button variant="secondary" disabled={busy} onClick={() => setDecision("DECLINED")}>{tr("Décliner", "Decline")}</Button>
              {inq.status === "PENDING" && (
                <Button variant="ghost" isLoading={busy} onClick={() => mutation.mutate({ status: "READ" })}>{tr("Marquer comme lue", "Mark as read")}</Button>
              )}
            </>
          ) : (
            <Button variant="ghost" isLoading={busy} onClick={() => mutation.mutate({ status: "READ" })}>{tr("Remettre à traiter", "Move back to handle")}</Button>
          )}
          <a href={`mailto:${inq.senderEmail}?subject=Re:%20Votre%20demande%20de%20booking%20AfroMix`} className={buttonVariants({ variant: "outline" })}>
            {tr("Écrire un e-mail", "Send an email")}
          </a>
          {inq.senderPhone && (
            <a href={`https://wa.me/${inq.senderPhone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              WhatsApp
            </a>
          )}
        </div>
      )}
    </li>
  );
}
