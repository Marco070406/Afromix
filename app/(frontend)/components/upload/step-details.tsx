"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { MAX_TAG_LENGTH, MAX_TAGS, mixTags } from "@/app/(frontend)/components/upload/mix-tags";
import { StepFooter, StepTitle } from "@/app/(frontend)/components/upload/step-shell";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Select } from "@/app/(frontend)/components/ui/select";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { cn, GENRE_LABELS, genreLabel, MIX_TYPE_LABELS, SUB_GENRES } from "@/app/(frontend)/lib/utils";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const makeSchema = (tr: Translate) => z.object({
  title: z.string().min(2, tr("Le titre doit comporter au moins 2 caractères", "The title needs at least 2 characters")).max(100),
  description: z.string().max(2000).optional(),
  genre: z.string().min(1),
  subGenre: z.string().optional(),
  mixType: z.string().min(1),
  tags: z.string().optional(),
}).superRefine(({ subGenre, tags: rawTags }, ctx) => {
  const tags = mixTags(subGenre, rawTags);
  if (tags.length > MAX_TAGS) {
    const max = subGenre ? MAX_TAGS - 1 : MAX_TAGS;
    ctx.addIssue({ code: "custom", path: ["tags"], message: tr(`${max} mots-clés au maximum`, `${max} tags at most`) });
  } else if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
    ctx.addIssue({ code: "custom", path: ["tags"], message: tr(`${MAX_TAG_LENGTH} caractères au maximum par mot-clé`, `${MAX_TAG_LENGTH} characters at most per tag`) });
  }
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
  /** Textes de la page de modification ; par défaut, ceux de l'envoi */
  title?: string;
  submitLabel?: string;
}

export function StepDetails({ draft, onDone, title, submitLabel }: StepDetailsProps) {
  const { language, tr } = useI18n();
  const { register, handleSubmit, control, setValue, formState: { errors, isSubmitting } } = useForm<MixDetails>({
    resolver: zodResolver(makeSchema(tr)),
    defaultValues: draft?.details ?? { title: "", description: "", tags: "", genre: "AFROBEATS", subGenre: "", mixType: "DJ_MIX" },
  });
  const subGenres = SUB_GENRES[useWatch({ control, name: "genre" })] ?? [];

  const save = async (details: MixDetails) => {
    const { tags: rawTags, subGenre, ...rest } = details;
    const payload = { ...rest, tags: mixTags(subGenre, rawTags) };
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
      <StepTitle title={title ?? tr("Présentez votre mix", "Introduce your mix")} />
      <div className="space-y-5">
        <Input label={tr("Titre", "Title")} placeholder="Amapiano Lagos Sunset, vol. 3" error={errors.title?.message} {...register("title")} />
        <Textarea
          label={tr("Description (facultative)", "Description (optional)")}
          rows={4}
          placeholder={tr("Où et quand ce set a été joué, ce qu'on y entend…", "Where and when you played it, what's in it…")}
          {...register("description")}
        />
        <div className={cn("grid gap-5", subGenres.length > 0 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          <Controller
            control={control}
            name="genre"
            render={({ field: { onChange, ...field } }) => (
              <Select
                {...field}
                label={tr("Genre", "Genre")}
                error={errors.genre?.message}
                onValueChange={(genre) => { onChange(genre); setValue("subGenre", ""); }}
                options={Object.keys(GENRE_LABELS).map((id) => ({ value: id, label: genreLabel(id, language) }))}
              />
            )}
          />
          {subGenres.length > 0 && (
            <Controller
              control={control}
              name="subGenre"
              render={({ field: { onChange, value, ...field } }) => (
                <Select
                  {...field}
                  value={value ?? ""}
                  label={tr("Sous-genre", "Sub-genre")}
                  onValueChange={onChange}
                  options={[{ value: "", label: tr("Non précisé", "Not specified") }, ...subGenres.map((name) => ({ value: name, label: name }))]}
                />
              )}
            />
          )}
          <Controller
            control={control}
            name="mixType"
            render={({ field: { onChange, ...field } }) => (
              <Select
                {...field}
                label={tr("Type de set", "Type of set")}
                error={errors.mixType?.message}
                onValueChange={onChange}
                options={Object.entries(MIX_TYPE_LABELS).map(([id, label]) => ({ value: id, label }))}
              />
            )}
          />
        </div>
        <Input label={tr("Mots-clés, séparés par des virgules (facultatif)", "Tags, separated by commas (optional)")} placeholder="afrobeats, club, live, accra" error={errors.tags?.message} {...register("tags")} />
      </div>
      <StepFooter>
        <Button type="submit" isLoading={isSubmitting}>{submitLabel ?? tr("Continuer vers l'audio", "Continue to audio")}</Button>
      </StepFooter>
    </form>
  );
}
