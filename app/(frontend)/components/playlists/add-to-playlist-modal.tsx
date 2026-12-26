"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PlaylistCover } from "@/app/(frontend)/components/playlists/playlist-cover";
import { Button, buttonVariants } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { playlistsApi, type PlaylistSummary } from "@/app/(frontend)/lib/api/playlists";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export interface PlaylistItemTarget {
  id: string;
  type: "mix" | "track";
  title: string;
  coverUrl?: string | null;
  artistName?: string;
}

interface AddToPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: PlaylistItemTarget | null;
}

export function AddToPlaylistModal({
  isOpen,
  onClose,
  target,
}: AddToPlaylistModalProps) {
  const { tr } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [addedPlaylistIds, setAddedPlaylistIds] = useState<Set<string>>(new Set());
  const [loadingPlaylistId, setLoadingPlaylistId] = useState<string | null>(null);

  // Fetch user's playlists
  const { data: playlistsData, isLoading } = useQuery({
    queryKey: ["playlists", user?.id],
    queryFn: () => playlistsApi.list({ userId: user?.id, pageSize: 50 }),
    enabled: !!user && isOpen,
  });

  const playlists: PlaylistSummary[] = playlistsData?.data ?? [];

  // Mutation: add item to an existing playlist
  const addToPlaylistMutation = useMutation({
    mutationFn: async ({ playlistId }: { playlistId: string }) => {
      if (!target) return;
      setLoadingPlaylistId(playlistId);
      if (target.type === "mix") {
        return playlistsApi.addItem(playlistId, { mixId: target.id });
      } else {
        return playlistsApi.addItem(playlistId, { trackId: target.id });
      }
    },
    onSuccess: (_, { playlistId }) => {
      setAddedPlaylistIds((prev) => new Set(prev).add(playlistId));
      const pl = playlists.find((p) => p.id === playlistId);
      toast.success(
        pl ? tr(`Ajouté à « ${pl.title} »`, `Added to “${pl.title}”`) : tr("Ajouté à la playlist", "Added to the playlist")
      );
      queryClient.invalidateQueries({ queryKey: ["playlists", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] });
    },
    onError: (err: Error) => {
      const msg = err?.message || tr("Impossible d'ajouter à cette playlist", "Could not add to this playlist");
      toast.error(msg);
    },
    onSettled: () => {
      setLoadingPlaylistId(null);
    },
  });

  // Mutation: create a new playlist AND immediately add the current item
  const createAndAddMutation = useMutation({
    mutationFn: async () => {
      if (!target || !newTitle.trim()) return;
      const created = await playlistsApi.create({
        title: newTitle.trim(),
        isPublic,
      });
      const playlistId = created.data.id;
      if (target.type === "mix") {
        await playlistsApi.addItem(playlistId, { mixId: target.id });
      } else {
        await playlistsApi.addItem(playlistId, { trackId: target.id });
      }
      return created.data;
    },
    onSuccess: (createdPlaylist) => {
      if (createdPlaylist) {
        setAddedPlaylistIds((prev) => new Set(prev).add(createdPlaylist.id));
        toast.success(tr(`Playlist « ${createdPlaylist.title} » créée et titre ajouté`, `Playlist “${createdPlaylist.title}” created and track added`));
      }
      setNewTitle("");
      setIsCreatingNew(false);
      queryClient.invalidateQueries({ queryKey: ["playlists", user?.id] });
    },
    onError: () => {
      toast.error(tr("Erreur lors de la création de la playlist", "Failed to create the playlist"));
    },
  });

  const handleToggleAdd = (playlistId: string) => {
    if (addedPlaylistIds.has(playlistId)) {
      toast.info(tr("Déjà présent dans cette playlist", "Already in this playlist"));
      return;
    }
    addToPlaylistMutation.mutate({ playlistId });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createAndAddMutation.mutate();
  };

  if (!isOpen || !target) return null;

  return (
    <Modal
      title={tr("Ajouter à une playlist", "Add to a playlist")}
      description={target.artistName ? `${target.title}, ${target.artistName}` : target.title}
      onClose={onClose}
      size="sm"
    >
      {!user ? (
        <>
          <p className="text-muted">{tr("Connectez-vous pour créer des playlists et y ajouter des titres.", "Log in to create playlists and add tracks to them.")}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/login" onClick={onClose} className={buttonVariants()}>{tr("Se connecter", "Log in")}</Link>
            <Link href="/register" onClick={onClose} className={buttonVariants({ variant: "secondary" })}>{tr("Créer un compte", "Create an account")}</Link>
          </div>
        </>
      ) : (
        <>
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : playlists.length === 0 ? (
            <p className="text-sm text-muted">{tr("Vous n'avez pas encore de playlist. Créez la première ci-dessous.", "You don't have a playlist yet. Create the first one below.")}</p>
          ) : (
            <ul className="border-b border-line">
              {playlists.map((pl) => {
                const isAdded = addedPlaylistIds.has(pl.id);
                const plural = pl.itemCount > 1 ? "s" : "";
                return (
                  <li key={pl.id} className="border-t border-line">
                    <button
                      type="button"
                      onClick={() => handleToggleAdd(pl.id)}
                      disabled={loadingPlaylistId === pl.id}
                      className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-white/[0.04]"
                    >
                      <PlaylistCover src={pl.coverUrl} size={48} className="h-12 w-12 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-white">{pl.title}</span>
                        <span className="block text-sm text-muted">
                          {pl.itemCount} {tr(`titre${plural}`, `track${plural}`)}, {pl.isPublic ? tr("publique", "public") : tr("privée", "private")}
                        </span>
                      </span>
                      {loadingPlaylistId === pl.id ? <Loader2 aria-hidden className="mr-2 h-5 w-5 animate-spin text-muted" />
                        : isAdded ? <span className="mr-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-400"><Check aria-hidden className="h-4 w-4" />{tr("Ajouté", "Added")}</span>
                        : <Plus aria-hidden className="mr-2 h-5 w-5 text-muted" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!isCreatingNew ? (
            <Button variant="secondary" onClick={() => setIsCreatingNew(true)} className="mt-5 w-full">
              <Plus className="h-4 w-4" />
              {tr("Nouvelle playlist", "New playlist")}
            </Button>
          ) : (
            <form onSubmit={handleCreateSubmit} className="mt-6 space-y-4 animate-fade-in">
              <Input
                label={tr("Nom de la playlist", "Playlist name")}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={tr("Soirée Afrobeats", "Afrobeats night")}
                maxLength={100}
                autoFocus
              />
              <Switch label={tr("Playlist publique", "Public playlist")} checked={isPublic} onChange={setIsPublic} />
              <div className="flex gap-2">
                <Button type="submit" disabled={!newTitle.trim()} isLoading={createAndAddMutation.isPending} className="flex-1">{tr("Créer et ajouter", "Create and add")}</Button>
                <Button variant="ghost" onClick={() => { setIsCreatingNew(false); setNewTitle(""); }} type="button">{tr("Annuler", "Cancel")}</Button>
              </div>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
