"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { CreatePlaylistModal } from "@/app/(frontend)/components/playlists/create-playlist-modal";
import { PlaylistRow } from "@/app/(frontend)/components/playlists/playlist-row";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { playlistsApi } from "@/app/(frontend)/lib/api/playlists";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function PlaylistsPage() {
  const { tr } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["playlists", user?.id],
    queryFn: () => playlistsApi.list({ userId: user?.id }),
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => playlistsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      toast.success(tr("Playlist supprimée", "Playlist deleted"));
    },
    onError: () => toast.error(tr("Impossible de supprimer la playlist", "Could not delete the playlist")),
  });

  const playlists = data?.data ?? [];

  return (
    <RequireAuth>
      <div className="page">
        <PageHeader
          title={tr("Mes playlists", "My playlists")}
          actions={
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              {tr("Nouvelle playlist", "New playlist")}
            </Button>
          }
        />
        {showCreate && <CreatePlaylistModal onClose={() => setShowCreate(false)} />}
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
        ) : playlists.length > 0 ? (
          <ul className="border-b border-line">
            {playlists.map((p) => <PlaylistRow key={p.id} playlist={p} onDelete={(id) => deleteMutation.mutate(id)} />)}
          </ul>
        ) : (
          <EmptyState
            title={tr("Aucune playlist", "No playlists")}
            description={tr("Rassemblez vos mixes et morceaux préférés, puis partagez-les.", "Gather your favourite mixes and tracks, then share them.")}
            action={{ label: tr("Créer ma première playlist", "Create my first playlist"), onClick: () => setShowCreate(true) }}
          />
        )}
      </div>
    </RequireAuth>
  );
}
