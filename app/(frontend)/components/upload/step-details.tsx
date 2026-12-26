"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Select } from "@/app/(frontend)/components/ui/select";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { GENRE_LABELS, genreLabel, MIX_TYPE_LABELS } from "@/app/(frontend)/lib/utils";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const makeSchema = (tr: Translate) => z.object({
  title: z.string().min(2, tr("Le titre doit comporter au moins 2 caractères", "The title needs at least 2 characters")).max(100),
  description: z.string().max(2000).optional(),
  genre: z.string().min(1),
  mixType: z.string().min(1),
  tags: z.string().optional(),
});
export type MixDetails = z.infer<ReturnType<typeof makeSchema>>;

export interface MixDraft {
  id: string;
  slug: string;
  details: MixDetails;
}

interface StepDetailsProps {
  draft: MixDraft | null;
  onDone: (draft: MixDraft) => void;
}

export function StepDetails({ draft, onDone }: StepDetailsProps) {
  const { language, tr } = useI18n();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<MixDetails>({
    resolver: zodResolver(makeSchema(tr)),
    defaultValues: draft?.details ?? { title: "", description: "", tags: "", genre: "AFROBEATS", mixType: "DJ_MIX" },
  });

  const save = async (details: MixDetails) => {
    const { tags: rawTags, ...rest } = details;
    const payload = { ...rest, tags: (rawTags ?? "").split(",").map((t) => t.trim()).filter(Boolean) };
    try {
      if (draft) {
        // Retour en arrière : on corrige le brouillon au lieu d'en créer un second
        await mixesApi.update(draft.id, payload);
        onDone({ ...draft, details });
        return;
      }
      const { data } = await mixesApi.create(payload);
      onDone({ id: data.id, slug: data.slug, details });
      toast.success(tr("Brouillon enregistré", "Draft saved"));
    } catch {
      toast.error(tr("Impossible d'enregistrer le mix", "Could not save the mix"));
    }
  };

  return (
    <form onSubmit={handleSubmit(save)} noValidate>
      <StepTitle title={tr("Présentez votre mix", "Introduce your mix")} />
      <div className="space-y-5">
        <Input label={tr("Titre", "Title")} placeholder="Amapiano Lagos Sunset, vol. 3" error={errors.title?.message} {...register("title")} />
        <Textarea
          label={tr("Description (facultative)", "Description (optional)")}
          rows={4}
          placeholder={tr("Où et quand ce set a été joué, ce qu'on y entend…", "Where and when you played it, what's in it…")}
          {...register("description")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label={tr("Genre", "Genre")} error={errors.genre?.message} {...register("genre")}>
            {Object.keys(GENRE_LABELS).map((id) => <option key={id} value={id}>{genreLabel(id, language)}</option>)}
          </Select>
          <Select label={tr("Type de set", "Type of set")} error={errors.mixType?.message} {...register("mixType")}>
            {Object.entries(MIX_TYPE_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </Select>
        </div>
        <Input label={tr("Mots-clés, séparés par des virgules (facultatif)", "Tags, separated by commas (optional)")} placeholder="afrobeats, club, live, accra" {...register("tags")} />
      </div>
      <StepFooter>
        <Button type="submit" isLoading={isSubmitting}>{tr("Continuer vers l'audio", "Continue to audio")}</Button>
      </StepFooter>
    </form>
  );
}
