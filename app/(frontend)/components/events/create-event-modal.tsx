"use client";

import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Upload } from "lucide-react";
import { uploadErrorMessage, uploadImage } from "@/app/(frontend)/lib/upload-image";
import { eventsApi, type CreateEventInput } from "@/app/(frontend)/lib/api/events";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { DateField } from "@/app/(frontend)/components/ui/date-field";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Select } from "@/app/(frontend)/components/ui/select";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { cn } from "@/app/(frontend)/lib/utils";

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateEventModal({ isOpen, onClose }: CreateEventModalProps) {
  const { isAdmin } = useAuth();
  const { language, tr } = useI18n();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [ticketUrl, setTicketUrl] = useState("");
  const [selectedArtistId, setSelectedArtistId] = useState("");

  // Cover upload state
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverUploadProgress, setCoverUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Only load artist list if admin
  const { data: artistsData } = useQuery({
    queryKey: ["artists-list-select"],
    queryFn: () => artistsApi.list({ pageSize: 50 }),
    enabled: isOpen && isAdmin,
  });

  const artists = artistsData?.data ?? [];

  // Handle file selection (from input or drag-and-drop)
  const handleFileSelect = useCallback((file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error(
        language === "fr"
          ? tr("Format non supporté. Utilisez JPEG, PNG ou WebP.", "Unsupported format. Use JPEG, PNG or WebP.")
          : "Unsupported format. Use JPEG, PNG, or WebP."
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(
        language === "fr" ? "Image trop lourde (max 10 MB)" : "Image too large (max 10 MB)"
      );
      return;
    }
    setCoverFile(file);
    const objectUrl = URL.createObjectURL(file);
    setCoverPreview(objectUrl);
  }, [language, tr]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const removeCover = () => {
    setCoverFile(null);
    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
      setCoverPreview(null);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Drag-and-drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  // Envoie l'affiche (R2/S3, ou disque en local) et retourne son URL publique
  const uploadCoverToStorage = async (file: File): Promise<string | null> => {
    try {
      setCoverUploading(true);
      setCoverUploadProgress(0);
      const { url } = await uploadImage(file, "events", setCoverUploadProgress);
      setCoverUploadProgress(100);
      return url;
    } catch (err) {
      toast.error(uploadErrorMessage(err, tr));
      return null;
    } finally {
      setCoverUploading(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateEventInput) => eventsApi.create(input),
    onSuccess: () => {
      if (isAdmin) {
        toast.success(
          language === "fr"
            ? tr("Événement créé et publié avec succès !", "Event created and published!")
            : "Event created and published successfully!"
        );
      } else {
        toast.success(
          language === "fr"
            ? tr("Événement soumis ! Il sera visible dès validation par un administrateur.", "Event submitted! It will appear once an admin approves it.")
            : "Event submitted! It will appear once approved by an admin."
        );
      }
      queryClient.invalidateQueries({ queryKey: ["events"] });
      handleClose();
    },
    onError: (err: Error) => {
      const msg = err?.message || (language === "fr" ? "Erreur lors de la création" : "Failed to create event");
      toast.error(msg);
    },
  });

  const handleClose = () => {
    setTitle("");
    setDescription("");
    setVenue("");
    setCity("");
    setCountry("");
    setStartAt("");
    setEndAt("");
    setTicketUrl("");
    setSelectedArtistId("");
    removeCover();
    onClose();
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(language === "fr" ? "Veuillez entrer un titre" : "Please provide a title");
      return;
    }
    if (!startAt) {
      toast.error(language === "fr" ? "Veuillez choisir une date de début" : "Please provide a start date");
      return;
    }

    setIsSubmitting(true);

    // Upload cover if a file is selected
    let finalCoverUrl: string | undefined;
    if (coverFile) {
      const url = await uploadCoverToStorage(coverFile);
      // Échec : on ne crée pas l'événement sans son affiche, l'utilisateur peut réessayer
      if (!url) {
        setIsSubmitting(false);
        return;
      }
      finalCoverUrl = url;
    }

    const payload: CreateEventInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      venue: venue.trim() || undefined,
      city: city.trim() || undefined,
      country: country.trim() || undefined,
      startAt: new Date(startAt).toISOString(),
      endAt: endAt ? new Date(endAt).toISOString() : undefined,
      ticketUrl: ticketUrl.trim() || undefined,
      coverUrl: finalCoverUrl,
      artistId: isAdmin && selectedArtistId ? selectedArtistId : undefined,
    };

    createMutation.mutate(payload);
    setIsSubmitting(false);
  };

  const isBusy = isSubmitting || coverUploading || createMutation.isPending;

  if (!isOpen) return null;

  return (
    <Modal
      title={tr("Créer un événement", "Create an event")}
      description={isAdmin
        ? tr("Il sera publié tout de suite.", "It will be published right away.")
        : tr("Il sera visible après validation par l'équipe AfroMix.", "It will appear once the AfroMix team approves it.")}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label={tr("Titre", "Title")}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={tr("ex. Nuit Amapiano", "e.g. Amapiano Night")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <DateField label={tr("Début", "Starts")} required defaultTime="22:00" value={startAt} onChange={setStartAt} />
          <DateField label={tr("Fin (facultatif)", "Ends (optional)")} defaultTime="04:00" min={startAt.split("T")[0] || undefined} value={endAt} onChange={setEndAt} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Input label={tr("Salle", "Venue")} value={venue} onChange={(e) => setVenue(e.target.value)} placeholder={tr("ex. Palais des Congrès", "e.g. Palais des Congrès")} />
          <Input label={tr("Ville", "City")} value={city} onChange={(e) => setCity(e.target.value)} placeholder={tr("ex. Lomé", "e.g. Lomé")} />
          <Input label={tr("Pays", "Country")} value={country} onChange={(e) => setCountry(e.target.value)} placeholder={tr("ex. Togo", "e.g. Togo")} />
        </div>
        <Input type="url" label={tr("Lien de billetterie", "Ticket link")} value={ticketUrl} onChange={(e) => setTicketUrl(e.target.value)} placeholder="https://shotgun.live/..." />

        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-200">{tr("Affiche", "Poster")}</p>
          {coverPreview ? (
            <div className="relative overflow-hidden rounded-2xl bg-surface-2">
              {/* Aperçu local du fichier choisi : next/image n'apporte rien ici */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverPreview} alt={tr("Aperçu de l'affiche", "Poster preview")} className="h-52 w-full object-cover" />
              <div className="flex items-center justify-between gap-3 px-4 py-2">
                <p className="min-w-0 truncate text-sm text-zinc-200">
                  {coverUploading ? tr(`Envoi de l'affiche, ${coverUploadProgress} %`, `Uploading poster, ${coverUploadProgress}%`) : coverFile?.name}
                </p>
                <Button type="button" variant="ghost" size="icon" onClick={removeCover} disabled={isBusy} aria-label={tr("Retirer l'affiche", "Remove poster")}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {coverUploading && (
                <div className="h-1 origin-left bg-brand-gradient transition-transform" style={{ transform: `scaleX(${coverUploadProgress / 100})` }} />
              )}
            </div>
          ) : (
            <button
              type="button"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center",
                isDragging ? "border-brand bg-brand/10" : "border-line-strong hover:border-white/40 hover:bg-white/[0.03]"
              )}
            >
              <Upload className="h-6 w-6 text-subtle" />
              <span className="text-sm font-medium text-white">
                {isDragging ? tr("Déposez l'image ici", "Drop the image here") : tr("Choisissez une image ou déposez-la ici", "Choose an image or drop it here")}
              </span>
              <span className="text-xs text-muted">{tr("JPEG, PNG ou WebP, 10 Mo maximum", "JPEG, PNG or WebP, 10 MB max")}</span>
            </button>
          )}
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileInputChange} />
        </div>

        {isAdmin && (
          <Select
            label={tr("DJ associé (facultatif)", "Linked DJ (optional)")}
            value={selectedArtistId} onValueChange={setSelectedArtistId}
            options={[
              { value: "", label: tr("Aucun, événement AfroMix", "None, AfroMix event") },
              ...artists.map((art) => ({ value: art.id, label: art.country ? `${art.stageName} (${art.country})` : art.stageName })),
            ]}
          />
        )}
        <Textarea
          label={tr("Description", "Description")}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={tr("Programmation, horaires, informations pratiques", "Line-up, times, practical info")}
        />

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isBusy}>{tr("Annuler", "Cancel")}</Button>
          <Button type="submit" isLoading={isBusy}>{tr("Publier l'événement", "Publish event")}</Button>
        </div>
      </form>
    </Modal>
  );
}
