"use client";

import { ArrowUpRight, Mail, Phone } from "lucide-react";
import type { ArtistDetail } from "@/types/api";
import { Button } from "@/app/(frontend)/components/ui/button";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface ChannelProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  external?: boolean;
}

function Channel({ href, icon, label, value, external }: ChannelProps) {
  return (
    <li className="border-t border-line">
      <a
        href={href}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        className="group flex min-h-16 items-center gap-4 py-3"
      >
        <span className="text-muted group-hover:text-white">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-white">{label}</span>
          <span className="block break-all text-sm text-muted">{value}</span>
        </span>
        <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-subtle transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
      </a>
    </li>
  );
}

/** Onglet Booking de la page d'un DJ : formulaire, WhatsApp, e-mail et conditions. */
export function ArtistBooking({ artist, onOpenForm }: { artist: ArtistDetail; onOpenForm: () => void }) {
  const { tr } = useI18n();
  const phoneDigits = artist.bookingPhone?.replace(/[^0-9]/g, "") ?? "";
  const message = encodeURIComponent(
    tr(
      `Bonjour ${artist.stageName}, je vous contacte via AfroMix concernant une prestation.`,
      `Hello ${artist.stageName}, I'm contacting you through AfroMix about a booking.`
    )
  );
  const subject = encodeURIComponent(tr(`Demande de booking AfroMix, ${artist.stageName}`, `AfroMix booking request, ${artist.stageName}`));

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
          {tr(`Réserver ${artist.stageName}`, `Book ${artist.stageName}`)}
        </h2>
        <p className="mt-2 max-w-[52ch] text-muted">
          {tr(
            "Club, festival, mariage ou soirée privée : décrivez votre événement, le DJ vous répond directement.",
            "Club, festival, wedding or private party: describe your event and the DJ replies to you directly."
          )}
        </p>
        <Button size="lg" className="mt-6" onClick={onOpenForm}>{tr("Envoyer une demande", "Send a request")}</Button>
        {(phoneDigits || artist.bookingEmail) && (
          <ul className="mt-8 border-b border-line">
            {phoneDigits && (
              <Channel external href={`https://wa.me/${phoneDigits}?text=${message}`} icon={<Phone className="h-5 w-5" />} label="WhatsApp" value={artist.bookingPhone ?? ""} />
            )}
            {artist.bookingEmail && (
              <Channel href={`mailto:${artist.bookingEmail}?subject=${subject}`} icon={<Mail className="h-5 w-5" />} label="E-mail" value={artist.bookingEmail} />
            )}
          </ul>
        )}
      </div>
      {artist.bookingNotes && (
        <div>
          <h3 className="text-xl font-bold text-white">{tr("Conditions et prestations", "Terms and services")}</h3>
          <p className="mt-3 max-w-[64ch] whitespace-pre-wrap leading-relaxed text-zinc-200">{artist.bookingNotes}</p>
        </div>
      )}
    </div>
  );
}
