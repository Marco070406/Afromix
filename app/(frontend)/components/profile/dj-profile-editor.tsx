"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookingInquiriesPanel } from "@/app/(frontend)/components/artists/booking-inquiries-panel";
import { DjBookingForm, DjIdentityForm, EMPTY_DJ_FORM, toProfileUpdate, type DjFormValues } from "@/app/(frontend)/components/profile/dj-profile-form";
import { DjProfileHeader } from "@/app/(frontend)/components/profile/dj-profile-header";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type EditorTab = "profile" | "contact" | "inquiries";

export function DjProfileEditor() {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<EditorTab>("profile");
  const [form, setForm] = useState<DjFormValues>(EMPTY_DJ_FORM);

  const { data: artistData, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-artist-profile"],
    queryFn: () => artistsApi.getMyProfile(),
  });
  const { data: inquiriesData, isLoading: inquiriesLoading } = useQuery({
    queryKey: ["my-booking-inquiries"],
    queryFn: () => artistsApi.getMyInquiries(),
  });

  const artist = artistData?.data;
  const inquiries = inquiriesData?.data ?? [];
  // Le compteur de l'onglet ne montre que les nouvelles demandes, pas l'historique
  const pending = inquiries.filter((i) => i.status === "PENDING").length;

  // Remplit le formulaire quand le profil serveur arrive ou change (ajustement pendant le rendu)
  const [syncedArtist, setSyncedArtist] = useState<typeof artist | null>(null);
  if (artist !== syncedArtist) {
    setSyncedArtist(artist);
    if (artist) {
      setForm({
        stageName: artist.stageName || "",
        bio: artist.bio || "",
        country: artist.country || "",
        city: artist.city || "",
        website: artist.website || "",
        instagram: artist.instagram || "",
        soundcloud: artist.soundcloud || "",
        twitter: artist.twitter || "",
        youtube: artist.youtube || "",
        tiktok: artist.tiktok || "",
        spotify: artist.spotify || "",
        genres: artist.genres || [],
        bookingEmail: artist.bookingEmail || "",
        bookingPhone: artist.bookingPhone || "",
        bookingNotes: artist.bookingNotes || "",
        availableForBooking: artist.availableForBooking ?? true,
      });
    }
  }

  const saveMutation = useMutation({
    mutationFn: () => artistsApi.updateMyProfile(toProfileUpdate(form)),
    onSuccess: (res) => {
      toast.success(tr("Profil DJ enregistré", "DJ profile saved"));
      queryClient.invalidateQueries({ queryKey: ["my-artist-profile"] });
      queryClient.invalidateQueries({ queryKey: ["artist", res.data.slug] });
    },
    onError: (err: Error) => toast.error(err.message || tr("Impossible d'enregistrer le profil", "Could not save the profile")),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full sm:h-52" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isError || !artist) {
    return (
      <ErrorState
        title={tr("Profil DJ introuvable", "DJ profile not found")}
        message={tr("Ce compte n'est pas encore associé à un profil DJ actif.", "This account isn't linked to an active DJ profile yet.")}
        onRetry={() => refetch()}
      />
    );
  }

  const formProps = {
    form,
    onChange: (patch: Partial<DjFormValues>) => setForm((f) => ({ ...f, ...patch })),
    saving: saveMutation.isPending,
    onSubmit: (e: React.FormEvent) => {
      e.preventDefault();
      if (!form.stageName.trim()) toast.error(tr("Le nom de scène est obligatoire", "Stage name is required"));
      else saveMutation.mutate();
    },
  };

  return (
    <div>
      <DjProfileHeader slug={artist.slug} stageName={form.stageName} verified={!!artist.verified} avatarUrl={artist.avatarUrl || null} bannerUrl={artist.bannerUrl || null} />
      <Tabs
        label={tr("Profil DJ", "DJ profile")}
        tabs={[
          { id: "profile", label: tr("Profil et musique", "Profile and music") },
          { id: "contact", label: "Booking" },
          { id: "inquiries", label: tr("Demandes reçues", "Requests received"), count: pending },
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === "profile" && <DjIdentityForm {...formProps} />}
      {tab === "contact" && <DjBookingForm {...formProps} />}
      {tab === "inquiries" && <BookingInquiriesPanel inquiries={inquiries} isLoading={inquiriesLoading} />}
    </div>
  );
}
