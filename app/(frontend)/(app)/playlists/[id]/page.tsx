"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, Pencil, Play, Share2, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { EditPlaylistModal } from "@/app/(frontend)/components/playlists/edit-playlist-modal";
import { PlaylistCover } from "@/app/(frontend)/components/playlists/playlist-cover";
import { PlaylistItemRow } from "@/app/(frontend)/components/playlists/playlist-item-row";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { playlistsApi, type PlaylistDetail, type PlaylistItem } from "@/app/(frontend)/lib/api/playlists";
import { playable, playlistItemToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { formatDuration } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";

function PlaylistSkeleton() {
  return (
    <div className="page">
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end">
        <Skeleton className="h-40 w-40 sm:h-56 sm:w-56" />
        <Skeleton className="h-16 w-full max-w-md" />
      </div>
      <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
    </div>
  );
}

function moveItem(items: PlaylistItem[], from: number, to: number): PlaylistItem[] {
  const without = items.filter((_, i) => i !== from);
  return [...without.slice(0, to), items[from], ...without.slice(to)];
}

/** Partage de la playlist ; une playlist privée devient d'abord publique (propriétaire uniquement). */
function useSharePlaylist(id: string, title: string) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();

  const shareLink = async () => {
    const url = `${window.location.origin}/playlists/${id}`;
    if (navigator.share) {
      navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tr("Lien de la playlist copié", "Playlist link copied"));
    } catch {
      toast.error(tr("Copie impossible", "Could not copy the link"));
    }
  };

  // Le partage part dès la réponse du serveur, sans attendre le rechargement des données :
  // le navigateur exige qu'il suive de près le clic.
  const makePublic = useMutation({
    mutationFn: () => playlistsApi.update(id, { isPublic: true }),
    onSuccess: () => {
      void shareLink();
      toast.success(tr("Playlist rendue publique", "Playlist is now public"));
      queryClient.invalidateQueries({ queryKey: ["playlist", id] });
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
    onError: () => toast.error(tr("Impossible de rendre la playlist publique", "Could not make the playlist public")),
  });

  return { shareLink, makePublic };
}

interface PlaylistHeaderProps {
  playlist: PlaylistDetail;
  isOwner: boolean;
  items: PlaylistItem[];
}

function PlaylistHeader({ playlist, isOwner, items }: PlaylistHeaderProps) {
  const { tr } = useI18n();
  const { play, track: currentTrack, isPlaying, togglePlay } = usePlayer();
  const { shareLink, makePublic } = useSharePlaylist(playlist.id, playlist.title);
  const [editing, setEditing] = useState(false);

  const tracks = playable(items.map(playlistItemToPlayerTrack));
  const isCurrent = tracks.some((t) => t.id === currentTrack?.id);
  const totalDuration = items.reduce((sum, item) => sum + ((item.mix ?? item.track)?.durationSec ?? 0), 0);
  const plural = playlist.itemCount > 1 ? "s" : "";

  const shuffle = () => {
    const shuffled = tracks.map((t) => ({ t, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ t }) => t);
    play(shuffled[0], shuffled);
  };

  return (
    <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
      <PlaylistCover src={playlist.coverUrl} size={256} priority className="h-40 w-40 rounded-2xl sm:h-56 sm:w-56 lg:h-64 lg:w-64" />
      <div className="min-w-0 flex-1">
        <h1 className="type-poster break-words text-5xl text-white sm:text-6xl lg:text-7xl">{playlist.title}</h1>
        {playlist.description && <p className="mt-3 max-w-[60ch] text-pretty text-muted">{playlist.description}</p>}
        <p className="mt-3 text-sm text-muted">
          {tr("Par", "By")} <span className="font-semibold text-white">{playlist.owner.displayName || tr("un auditeur", "a listener")}</span>,{" "}
          {playlist.itemCount} {tr(`titre${plural}`, `track${plural}`)}
          {totalDuration > 0 && `, ${formatDuration(totalDuration)}`}
          {isOwner && `, ${playlist.isPublic ? tr("publique", "public") : tr("privée", "private")}`}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button size="lg" disabled={tracks.length === 0} onClick={() => (isCurrent ? togglePlay() : play(tracks[0], tracks))}>
            {isCurrent && isPlaying
              ? <><Pause className="h-5 w-5 fill-current" />{tr("Pause", "Pause")}</>
              : <><Play className="h-5 w-5 fill-current" />{tr("Tout écouter", "Play all")}</>}
          </Button>
          <Button variant="outline" size="icon" disabled={tracks.length < 2} onClick={shuffle} aria-label={tr("Lecture aléatoire", "Shuffle")} title={tr("Lecture aléatoire", "Shuffle")}>
            <Shuffle className="h-5 w-5" />
          </Button>
          {playlist.isPublic && (
            <Button variant="outline" size="icon" onClick={shareLink} aria-label={tr("Partager la playlist", "Share the playlist")} title={tr("Partager", "Share")}>
              <Share2 className="h-5 w-5" />
            </Button>
          )}
          {isOwner && (
            <Button variant="outline" size="icon" onClick={() => setEditing(true)} aria-label={tr("Modifier la playlist", "Edit playlist")} title={tr("Modifier", "Edit")}>
              <Pencil className="h-5 w-5" />
            </Button>
          )}
          {isOwner && !playlist.isPublic && (
            <Button
              variant="outline"
              isLoading={makePublic.isPending}
              onClick={() => makePublic.mutate()}
              title={tr("La playlist devient visible par toute personne qui a le lien", "Anyone with the link will be able to see the playlist")}
            >
              {tr("Rendre publique et partager", "Make public and share")}
            </Button>
          )}
        </div>
      </div>
      {editing && <EditPlaylistModal playlist={playlist} onClose={() => setEditing(false)} />}
    </header>
  );
}

function PlaylistItems({ playlistId, isOwner, items, onReorder }: { playlistId: string; isOwner: boolean; items: PlaylistItem[]; onReorder: (items: PlaylistItem[]) => void }) {
  const { tr } = useI18n();
  const { play, track: currentTrack, isPlaying, togglePlay } = usePlayer();
  const queryClient = useQueryClient();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] });
  const removeMutation = useMutation({
    mutationFn: (itemId: string) => playlistsApi.removeItem(playlistId, itemId),
    onSuccess: () => {
      refresh();
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      toast.success(tr("Titre retiré de la playlist", "Track removed from the playlist"));
    },
    onError: () => toast.error(tr("Impossible de retirer ce titre", "Could not remove this track")),
  });
  const reorderMutation = useMutation({
    mutationFn: (next: PlaylistItem[]) => playlistsApi.reorder(playlistId, next.map((item, position) => ({ id: item.id, position }))),
    onSuccess: refresh,
    onError: () => {
      refresh();
      toast.error(tr("L'ordre n'a pas pu être enregistré", "The order could not be saved"));
    },
  });

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = moveItem(items, from, to);
    onReorder(next);
    reorderMutation.mutate(next);
  };
  const endDrag = () => {
    if (dragIndex !== null && dragOverIndex !== null) move(dragIndex, dragOverIndex);
    setDragIndex(null);
    setDragOverIndex(null);
  };
  const playItem = (item: PlaylistItem) => {
    const target = playlistItemToPlayerTrack(item);
    if (!target) return;
    if (currentTrack?.id === target.id) togglePlay();
    else play(target, playable(items.map(playlistItemToPlayerTrack)));
  };

  return (
    <>
      <ol className="border-b border-line">
        {items.map((item, index) => {
          const isCurrent = currentTrack?.id === (item.mix ?? item.track)?.id;
          return (
            <PlaylistItemRow
              key={item.id}
              item={item}
              index={index}
              total={items.length}
              isOwner={isOwner}
              isCurrent={isCurrent}
              isPlaying={isCurrent && isPlaying}
              isDragging={dragIndex === index}
              onPlay={() => playItem(item)}
              onRemove={() => removeMutation.mutate(item.id)}
              onMove={(to) => move(index, to)}
              onDragStart={() => setDragIndex(index)}
              onDragEnter={() => setDragOverIndex(index)}
              onDragEnd={endDrag}
            />
          );
        })}
      </ol>
      <p role="status" className="mt-3 min-h-5 text-sm text-muted">
        {reorderMutation.isPending ? tr("Enregistrement de l'ordre…", "Saving the order…") : isOwner && items.length > 1 && (
          <span className="hidden sm:inline">{tr("Glissez une ligne pour changer l'ordre.", "Drag a row to change the order.")}</span>
        )}
      </p>
    </>
  );
}

export default function PlaylistDetailPage() {
  const { tr } = useI18n();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["playlist", id],
    queryFn: () => playlistsApi.get(id),
    enabled: !!id,
  });
  const playlist = data?.data;

  // Copie locale : l'ordre change à l'écran avant la réponse du serveur
  const [localItems, setLocalItems] = useState<PlaylistItem[]>(playlist?.items ?? []);
  const [syncedItems, setSyncedItems] = useState(playlist?.items);
  if (playlist?.items !== syncedItems) {
    setSyncedItems(playlist?.items);
    if (playlist?.items) setLocalItems(playlist.items);
  }

  if (isLoading) return <PlaylistSkeleton />;
  if (error || !playlist) {
    return (
      <div className="page">
        <ErrorState
          title={tr("Playlist introuvable", "Playlist not found")}
          message={tr("Elle est privée, ou elle a été supprimée.", "It's private, or it was deleted.")}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const isOwner = !!user && user.id === playlist.owner.id;
  return (
    <div className="page">
      <PlaylistHeader playlist={playlist} isOwner={isOwner} items={localItems} />
      {localItems.length > 0 ? (
        <PlaylistItems playlistId={id} isOwner={isOwner} items={localItems} onReorder={setLocalItems} />
      ) : (
        <EmptyState
          title={tr("Cette playlist est vide", "This playlist is empty")}
          description={isOwner ? tr("Sur un mix ou un morceau, touchez « Ajouter à une playlist ».", "On any mix or track, tap “Add to a playlist”.") : undefined}
          action={{ label: tr("Découvrir des mixes", "Discover mixes"), onClick: () => router.push("/explore") }}
        />
      )}
    </div>
  );
}
