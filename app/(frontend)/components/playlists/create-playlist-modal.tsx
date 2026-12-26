"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { playlistsApi } from "@/app/(frontend)/lib/api/playlists";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const makeSchema = (tr: Translate) => z.object({
  title: z.string().min(1, tr("Donnez un nom à la playlist", "Give the playlist a name")).max(100),
  description: z.string().max(500).optional(),
  isPublic: z.boolean(),
});
type CreateForm = z.infer<ReturnType<typeof makeSchema>>;

export function CreatePlaylistModal({ onClose }: { onClose: () => void }) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (d: CreateForm) => playlistsApi.create(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      toast.success(tr("Playlist créée", "Playlist created"));
      onClose();
    },
    onError: () => toast.error(tr("Impossible de créer la playlist", "Could not create the playlist")),
  });

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(makeSchema(tr)),
    defaultValues: { title: "", isPublic: true, description: "" },
  });
  const isPublic = useWatch({ control, name: "isPublic" });

  return (
    <Modal title={tr("Nouvelle playlist", "New playlist")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} noValidate className="space-y-5">
        <Input
          label={tr("Nom", "Name")}
          placeholder={tr("Soirée Afrobeats", "Afrobeats night")}
          maxLength={100}
          autoFocus
          error={errors.title?.message}
          {...register("title")}
        />
        <Textarea
          label={tr("Description (facultative)", "Description (optional)")}
          placeholder={tr("L'ambiance, l'occasion…", "The vibe, the occasion…")}
          maxLength={500}
          rows={2}
          {...register("description")}
        />
        <Switch
          label={tr("Playlist publique", "Public playlist")}
          description={isPublic ? tr("Visible sur votre profil et par lien.", "Visible on your profile and by link.") : tr("Visible par vous seul.", "Only visible to you.")}
          checked={isPublic}
          onChange={(value) => setValue("isPublic", value)}
        />
        <Button type="submit" className="w-full" isLoading={createMutation.isPending}>{tr("Créer la playlist", "Create playlist")}</Button>
      </form>
    </Modal>
  );
}
