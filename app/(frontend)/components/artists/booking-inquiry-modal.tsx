"use client";

import { useState } from "react";
import { artistsApi, type BookingInquiryData } from "@/app/(frontend)/lib/api/artists";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { toast } from "sonner";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip } from "@/app/(frontend)/components/ui/chip";
import { DateField } from "@/app/(frontend)/components/ui/date-field";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";

interface BookingInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  artistSlug: string;
  artistStageName: string;
  artistAvatarUrl?: string | null;
}

export const EVENT_TYPES = [
  { id: "CLUB", labelFr: "Soirée Club / Discothèque", labelEn: "Club / Nightclub Night" },
  { id: "FESTIVAL", labelFr: "Festival / Concert grand public", labelEn: "Festival / Public Concert" },
  { id: "WEDDING", labelFr: "Mariage / Cérémonie", labelEn: "Wedding / Ceremony" },
  { id: "PRIVATE", labelFr: "Événement privé / Anniversaire", labelEn: "Private Event / Birthday" },
  { id: "CONCERT", labelFr: "Concert Live / Première partie", labelEn: "Live Show / Opening Act" },
  { id: "OTHER", labelFr: "Autre prestation", labelEn: "Other Performance" },
] as const;

export function BookingInquiryModal({
  isOpen,
  onClose,
  artistSlug,
  artistStageName,
  artistAvatarUrl,
}: BookingInquiryModalProps) {
  const { user } = useAuth();
  const { language, tr } = useI18n();
  const [senderName, setSenderName] = useState(user?.profile?.displayName || "");
  const [senderEmail, setSenderEmail] = useState(user?.email || "");
  const [senderPhone, setSenderPhone] = useState("");
  const [eventType, setEventType] = useState<BookingInquiryData["eventType"]>("CLUB");
  const [eventDate, setEventDate] = useState("");
  const [eventCity, setEventCity] = useState("");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!senderName.trim()) {
      toast.error(language === "fr" ? "Veuillez indiquer votre nom" : "Please provide your name");
      return;
    }
    if (!senderEmail.trim()) {
      toast.error(language === "fr" ? "Veuillez indiquer votre email" : "Please provide your email");
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      toast.error(
        language === "fr"
          ? tr("Votre message doit contenir au moins 10 caractères", "Your message must be at least 10 characters")
          : "Message must be at least 10 characters"
      );
      return;
    }

    try {
      setIsSubmitting(true);
      await artistsApi.sendBookingInquiry(artistSlug, {
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        senderPhone: senderPhone.trim() || undefined,
        eventType,
        eventDate: eventDate ? new Date(eventDate).toISOString() : undefined,
        eventCity: eventCity.trim() || undefined,
        budget: budget.trim() || undefined,
        message: message.trim(),
      });

      setIsSuccess(true);
      toast.success(
        language === "fr"
          ? tr("Demande envoyée avec succès au DJ !", "Request sent to the DJ!")
          : "Booking inquiry sent to the DJ!"
      );
    } catch (err) {
      console.error("Booking inquiry error:", err);
      toast.error(
        (err instanceof Error && err.message) ||
          (language === "fr"
            ? tr("Impossible d'envoyer la demande. Réessayez plus tard.", "Could not send the request. Please try again later.")
            : "Failed to send inquiry. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    onClose();
  };

  if (isSuccess) {
    return (
      <Modal title={tr("Demande envoyée", "Request sent")} onClose={handleClose} size="sm">
        <p className="text-base leading-relaxed text-zinc-200">
          {tr(`${artistStageName} a reçu votre demande et vous répondra à l'adresse `, `${artistStageName} has your request and will reply to `)}
          <span className="break-all font-semibold text-white">{senderEmail}</span>.
        </p>
        <Button className="mt-6" variant="secondary" onClick={handleClose}>{tr("Fermer", "Close")}</Button>
      </Modal>
    );
  }

  return (
    <Modal
      title={
        <span className="flex items-center gap-3">
          <Avatar src={artistAvatarUrl} name={artistStageName} size={48} className="h-12 w-12 text-lg" />
          {tr(`Réserver ${artistStageName}`, `Book ${artistStageName}`)}
        </span>
      }
      description={tr("Le DJ reçoit votre demande par e-mail et par notification.", "The DJ gets your request by email and notification.")}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-zinc-200">{tr("Type de prestation", "Type of gig")}</legend>
          <div className="flex flex-wrap gap-2">
            {EVENT_TYPES.map((type) => (
              <Chip key={type.id} selected={eventType === type.id} onClick={() => setEventType(type.id)}>
                {tr(type.labelFr, type.labelEn)}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <DateField label={tr("Date de l'événement", "Event date")} value={eventDate} onChange={setEventDate} />
          <Input label={tr("Ville ou lieu", "City or venue")} value={eventCity} onChange={(e) => setEventCity(e.target.value)} placeholder={tr("ex. Abidjan", "e.g. Abidjan")} />
        </div>
        <Input
          label={tr("Budget (facultatif)", "Budget (optional)")}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          placeholder={tr("ex. 300 000 FCFA, ou à négocier", "e.g. 500 USD, or negotiable")}
        />
        <Textarea
          label={tr("Votre message", "Your message")}
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={tr("Durée du set, matériel sur place, ambiance souhaitée", "Set length, equipment on site, the vibe you want")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label={tr("Votre nom ou structure", "Your name or organisation")} required autoComplete="name" value={senderName} onChange={(e) => setSenderName(e.target.value)} />
          <Input type="tel" label={tr("WhatsApp ou téléphone (conseillé)", "WhatsApp or phone (recommended)")} autoComplete="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="+225 07 12 34 56 78" />
        </div>
        <Input type="email" label={tr("Votre adresse e-mail", "Your email address")} required autoComplete="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} placeholder="contact@example.com" />

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={handleClose}>{tr("Annuler", "Cancel")}</Button>
          <Button type="submit" isLoading={isSubmitting}>{tr("Envoyer la demande", "Send request")}</Button>
        </div>
      </form>
    </Modal>
  );
}
