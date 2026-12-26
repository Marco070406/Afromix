"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { playlistsApi, type PlaylistDetail } from "@/app/(frontend)/lib/api/playlists";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface EditPlaylistModalProps {
  playlist: PlaylistDetail;
  onClose: () => void;
}

export function EditPlaylistModal({ playlist, onClose }: EditPlaylistModalProps) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description ?? "");
  const [isPublic, setIsPublic] = useState(playlist.isPublic);

  const updateMutation = useMutation({
    mutationFn: () => playlistsApi.update(playlist.id, { title: title.trim(), description: description || undefined, isPublic }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlist", playlist.id] });
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      toast.success(tr("Playlist enregistrée", "Playlist saved"));
      onClose();
    },
    onError: () => toast.error(tr("Impossible d'enregistrer la playlist", "Could not save the playlist")),
  });

  return (
    <Modal title={tr("Modifier la playlist", "Edit playlist")} onClose={onClose} size="sm">
      <form onSubmit={(e) => { e.preventDefault(); updateMutation.mutate(); }} className="space-y-5">
        <Input label={tr("Nom", "Name")} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required autoFocus />
        <Textarea label={tr("Description (facultative)", "Description (optional)")} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} />
        <Switch
          label={tr("Playlist publique", "Public playlist")}
          description={isPublic ? tr("Visible sur votre profil et par lien.", "Visible on your profile and by link.") : tr("Visible par vous seul.", "Only visible to you.")}
          checked={isPublic}
          onChange={setIsPublic}
        />
        <Button type="submit" className="w-full" disabled={!title.trim()} isLoading={updateMutation.isPending}>{tr("Enregistrer", "Save")}</Button>
      </form>
    </Modal>
  );
}
