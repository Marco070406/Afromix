"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { BookingStatusBadge, eventTypeLabel } from "@/app/(frontend)/components/artists/booking-inquiries-panel";

/** Onglet Compte : suivi des demandes de booking envoyées aux DJs. Masqué s'il n'y en a aucune. */
export function SentInquiries() {
  const { language, tr } = useI18n();
  const { data } = useQuery({
    queryKey: ["sent-inquiries"],
    queryFn: () => artistsApi.getSentInquiries(),
    staleTime: 60 * 1000,
  });
  const inquiries = data?.data ?? [];
  if (inquiries.length === 0) return null;

  const locale = language === "fr" ? "fr-FR" : "en-US";

  return (
    <section>
      <h2 className="text-xl font-bold text-white">{tr("Mes demandes de booking", "My booking requests")}</h2>
      <ul className="mt-3 border-b border-line">
        {inquiries.map((inq) => (
          <li key={inq.id} className="flex items-center gap-4 border-t border-line py-3">
            <Avatar src={inq.artist.avatarUrl} name={inq.artist.stageName} size={48} className="h-12 w-12 text-base" />
            <div className="min-w-0 flex-1">
              <Link href={`/artists/${inq.artist.slug}`} className="block truncate font-semibold text-white underline-offset-4 hover:underline">
                {inq.artist.stageName}
              </Link>
              <p className="text-sm text-muted">
                {eventTypeLabel(inq.eventType, language)}
                {inq.eventDate && `, ${new Date(inq.eventDate).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`}
              </p>
            </div>
            <BookingStatusBadge status={inq.status} perspective="sender" tr={tr} />
          </li>
        ))}
      </ul>
    </section>
  );
}
