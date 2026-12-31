"use client";

import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip } from "@/app/(frontend)/components/ui/chip";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { Select } from "@/app/(frontend)/components/ui/select";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import type { ArtistProfileUpdate } from "@/app/(frontend)/lib/api/artists";
import { COUNTRY_CODES } from "@/app/(frontend)/lib/countries";
import { countryName, GENRE_LABELS, genreLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const MAX_GENRES = 6;

export interface DjFormValues {
  stageName: string;
  bio: string;
  country: string;
  city: string;
  website: string;
  instagram: string;
  soundcloud: string;
  twitter: string;
  youtube: string;
  tiktok: string;
  spotify: string;
  genres: string[];
  bookingEmail: string;
  bookingPhone: string;
  bookingNotes: string;
  availableForBooking: boolean;
}

export const EMPTY_DJ_FORM: DjFormValues = {
  stageName: "", bio: "", country: "", city: "", website: "", instagram: "", soundcloud: "", twitter: "",
  youtube: "", tiktok: "", spotify: "", genres: [], bookingEmail: "", bookingPhone: "", bookingNotes: "",
  availableForBooking: true,
};

/** Champs vides retirés, espaces nettoyés : ce qu'attend l'API. */
export function toProfileUpdate(form: DjFormValues): ArtistProfileUpdate {
  const optional = (value: string) => value.trim() || undefined;
  return {
    stageName: form.stageName.trim(),
    bio: form.bio.trim(),
    country: form.country || undefined,
    city: optional(form.city),
    website: optional(form.website),
    instagram: optional(form.instagram),
    soundcloud: optional(form.soundcloud),
    twitter: optional(form.twitter),
    youtube: optional(form.youtube),
    tiktok: optional(form.tiktok),
    spotify: optional(form.spotify),
    genres: form.genres,
    bookingEmail: optional(form.bookingEmail),
    bookingPhone: optional(form.bookingPhone),
    bookingNotes: optional(form.bookingNotes),
    availableForBooking: form.availableForBooking,
  };
}

interface DjFormProps {
  form: DjFormValues;
  onChange: (patch: Partial<DjFormValues>) => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
}

function SaveBar({ saving }: { saving: boolean }) {
  const { tr } = useI18n();
  return (
    <div className="border-t border-line pt-6 lg:pl-[21rem]">
      <Button type="submit" size="lg" isLoading={saving} className="max-sm:w-full">{tr("Enregistrer", "Save")}</Button>
    </div>
  );
}

export function DjIdentityForm({ form, onChange, onSubmit, saving }: DjFormProps) {
  const { language, tr } = useI18n();

  const toggleGenre = (id: string) => {
    if (form.genres.includes(id)) onChange({ genres: form.genres.filter((g) => g !== id) });
    else if (form.genres.length >= MAX_GENRES) toast.error(tr(`${MAX_GENRES} genres au maximum`, `${MAX_GENRES} genres at most`));
    else onChange({ genres: [...form.genres, id] });
  };

  const links: Array<{ key: "website" | "instagram" | "tiktok" | "twitter" | "youtube" | "soundcloud"; label: string; placeholder: string }> = [
    { key: "website", label: tr("Site web", "Website"), placeholder: "https://" },
    { key: "instagram", label: "Instagram", placeholder: "@dj_neptune" },
    { key: "tiktok", label: "TikTok", placeholder: "@dj_neptune" },
    { key: "twitter", label: "X (Twitter)", placeholder: "@dj_neptune" },
    { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@" },
    { key: "soundcloud", label: "SoundCloud", placeholder: "https://soundcloud.com/" },
  ];

  return (
    <form onSubmit={onSubmit}>
      <Panel title={tr("Identité", "Identity")} description={tr("Votre nom et votre parcours, en haut de votre page.", "Your name and story, at the top of your page.")} className="border-t-0">
        <div className="space-y-5">
          <Input label={tr("Nom de scène", "Stage name")} required value={form.stageName} onChange={(e) => onChange({ stageName: e.target.value })} placeholder="DJ Neptune" />
          <Textarea
            label={tr("Biographie", "Bio")} rows={5} value={form.bio} onChange={(e) => onChange({ bio: e.target.value })}
            placeholder={tr("Votre style, vos influences, vos résidences…", "Your style, influences, residencies…")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label={tr("Pays", "Country")}
              value={form.country}
              onValueChange={(country) => onChange({ country })}
              options={[{ value: "", label: tr("Choisir un pays", "Choose a country") }, ...COUNTRY_CODES.map((code) => ({ value: code, label: countryName(code, language) }))]}
            />
            <Input label={tr("Ville", "City")} value={form.city} onChange={(e) => onChange({ city: e.target.value })} placeholder="Lomé" />
          </div>
        </div>
      </Panel>

      <Panel
        title={tr("Genres musicaux", "Genres")}
        description={tr(`${form.genres.length} choisis sur ${MAX_GENRES} possibles.`, `${form.genres.length} of ${MAX_GENRES} chosen.`)}
      >
        <div role="group" aria-label={tr("Genres musicaux", "Genres")} className="flex flex-wrap gap-2">
          {Object.keys(GENRE_LABELS).filter((id) => id !== "OTHER").map((id) => (
            <Chip key={id} selected={form.genres.includes(id)} onClick={() => toggleGenre(id)}>{genreLabel(id, language)}</Chip>
          ))}
        </div>
      </Panel>

      <Panel title={tr("Liens", "Links")} description={tr("Un identifiant ou une adresse complète, au choix.", "A handle or a full address, either works.")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {links.map(({ key, label, placeholder }) => (
            <Input
              key={key} label={label} type={key === "website" ? "url" : "text"} placeholder={placeholder}
              value={form[key]} onChange={(e) => onChange({ [key]: e.target.value })}
            />
          ))}
        </div>
      </Panel>
      <SaveBar saving={saving} />
    </form>
  );
}

export function DjBookingForm({ form, onChange, onSubmit, saving }: DjFormProps) {
  const { tr } = useI18n();
  return (
    <form onSubmit={onSubmit}>
      <Panel
        title={tr("Disponibilité", "Availability")}
        description={tr("Indique aux organisateurs s'ils peuvent vous solliciter.", "Tells promoters whether they can reach out.")}
        className="border-t-0"
      >
        <Switch
          label={tr("J'accepte les demandes de booking", "I accept booking requests")}
          description={tr("« Disponible » s'affiche sur votre page publique.", "“Available” shows on your public page.")}
          checked={form.availableForBooking}
          onChange={(availableForBooking) => onChange({ availableForBooking })}
        />
      </Panel>
      <Panel title={tr("Coordonnées", "Contact details")} description={tr("Visibles par les organisateurs sur votre page.", "Visible to promoters on your page.")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Input
              label={tr("E-mail de booking", "Booking email")} type="email" value={form.bookingEmail}
              onChange={(e) => onChange({ bookingEmail: e.target.value })} placeholder={tr("booking@monnom.com", "booking@myname.com")}
            />
            <p className="mt-1.5 text-sm text-muted">{tr("Les demandes envoyées depuis votre page arrivent ici.", "Requests sent from your page arrive here.")}</p>
          </div>
          <div>
            <Input
              label={tr("Téléphone ou WhatsApp", "Phone or WhatsApp")} type="tel" value={form.bookingPhone}
              onChange={(e) => onChange({ bookingPhone: e.target.value })} placeholder="+225 07 12 34 56 78"
            />
            <p className="mt-1.5 text-sm text-muted">{tr("Avec l'indicatif : un bouton WhatsApp apparaît sur votre page.", "With the country code: a WhatsApp button appears on your page.")}</p>
          </div>
        </div>
      </Panel>
      <Panel title={tr("Conditions", "Terms")} description={tr("Tarifs indicatifs, matériel, déplacements.", "Indicative rates, gear, travel.")}>
        <Textarea
          label={tr("Conditions de booking", "Booking terms")} rows={4} value={form.bookingNotes} onChange={(e) => onChange({ bookingNotes: e.target.value })}
          placeholder={tr("Clubs, mariages et festivals, Afrique et Europe. Matériel : Pioneer CDJ-3000.", "Clubs, weddings and festivals, Africa and Europe. Gear: Pioneer CDJ-3000.")}
        />
      </Panel>
      <SaveBar saving={saving} />
    </form>
  );
}
