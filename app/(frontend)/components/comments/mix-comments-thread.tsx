"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import type { CommentDto, MixDetail } from "@/types/api";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { socialApi } from "@/app/(frontend)/lib/api/social";
import { mixToPlayerTrack } from "@/app/(frontend)/lib/player-track";
import { formatDuration } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { usePlayer } from "@/app/(frontend)/providers/player-provider";
import { hasTimestamp } from "@/app/(frontend)/components/comments/comment-content";
import { CommentItem, type CommentActions } from "@/app/(frontend)/components/comments/comment-item";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Chip, ChipRow } from "@/app/(frontend)/components/ui/chip";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";

const MAX_LENGTH = 1000;

/** Commentaires les plus récents ou les plus aimés, avec ou sans instant cité. */
function sortComments(comments: CommentDto[], sortBy: "recent" | "popular", timestampsOnly: boolean): CommentDto[] {
  return comments
    .filter((c) => !timestampsOnly || hasTimestamp(c.content))
    .toSorted((a, b) => (sortBy === "popular" ? b.likeCount - a.likeCount : Date.parse(b.createdAt) - Date.parse(a.createdAt)));
}

/** Mutations de la discussion : chacune recharge la liste et annonce son résultat. */
function useCommentMutations(mix: MixDetail) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: (text: string) => mixesApi.addComment(mix.id, text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", mix.slug] });
      queryClient.invalidateQueries({ queryKey: ["mix", mix.slug] });
      toast.success(tr("Commentaire publié", "Comment posted"));
    },
    onError: () => toast.error(tr("Erreur lors de la publication du commentaire", "Failed to post the comment")),
  });

  const replyMutation = useMutation({
    mutationFn: ({ parentId, text }: { parentId: string; text: string }) =>
      mixesApi.addComment(mix.id, text, parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", mix.slug] });
      toast.success(tr("Réponse envoyée", "Reply sent"));
    },
    onError: () => toast.error(tr("Erreur lors de l'envoi de la réponse", "Failed to send the reply")),
  });

  const likeMutation = useMutation({
    mutationFn: (commentId: string) => socialApi.likeComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", mix.slug] });
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ commentId, text }: { commentId: string; text: string }) =>
      socialApi.updateComment(commentId, text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", mix.slug] });
      toast.success(tr("Commentaire modifié", "Comment updated"));
    },
    onError: () => toast.error(tr("Impossible de modifier le commentaire", "Could not update the comment")),
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => socialApi.deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", mix.slug] });
      queryClient.invalidateQueries({ queryKey: ["mix", mix.slug] });
      toast.success(tr("Commentaire supprimé", "Comment deleted"));
    },
    onError: () => toast.error(tr("Erreur lors de la suppression", "Failed to delete")),
  });

  return { addMutation, replyMutation, likeMutation, editMutation, deleteMutation };
}

export function MixCommentsThread({ mix }: { mix: MixDetail }) {
  const { tr } = useI18n();
  const { user } = useAuth();
  const { play, track: currentTrack, currentTime, seek } = usePlayer();
  const { addMutation, replyMutation, likeMutation, editMutation, deleteMutation } = useCommentMutations(mix);
  const [newComment, setNewComment] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "popular">("recent");
  const [timestampsOnly, setTimestampsOnly] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["comments", mix.slug],
    queryFn: () => mixesApi.getComments(mix.id),
  });
  const comments = useMemo<CommentDto[]>(() => data?.data ?? [], [data]);
  const shown = useMemo(() => sortComments(comments, sortBy, timestampsOnly), [comments, sortBy, timestampsOnly]);
  const isThisMixLoaded = currentTrack?.id === mix.id;

  const playAt = (seconds: number, label: string) => {
    if (isThisMixLoaded) {
      seek(seconds);
      toast.success(tr(`Lecture calée à ${label}`, `Jumped to ${label}`));
      return;
    }
    const playerTrack = mixToPlayerTrack(mix);
    if (!playerTrack) {
      toast.error(tr("Audio indisponible pour ce mix", "Audio unavailable for this mix"));
      return;
    }
    play(playerTrack, undefined, seconds);
    toast.success(tr(`Lancement du mix à ${label}`, `Starting the mix at ${label}`));
  };

  const insertCurrentTime = () => {
    if (!isThisMixLoaded) {
      toast.info(tr("Lancez d'abord ce mix pour insérer l'instant écouté", "Start this mix first to insert the current time"));
      return;
    }
    const time = formatDuration(Math.floor(currentTime));
    setNewComment((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${time} `);
    textareaRef.current?.focus();
  };

  const actions: CommentActions = {
    onTimestampClick: playAt,
    onLike: (id) => likeMutation.mutate(id),
    onDelete: (id) => deleteMutation.mutate(id),
    onEdit: (commentId, text) => editMutation.mutateAsync({ commentId, text }),
    onReply: (parentId, text) => replyMutation.mutateAsync({ parentId, text }),
    requireLogin: () => {
      if (!user) toast.info(tr("Connectez-vous pour répondre", "Log in to reply"));
      return !!user;
    },
  };

  return (
    <div className="space-y-8">
      {user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const text = newComment.trim();
            if (text) addMutation.mutate(text, { onSuccess: () => setNewComment("") });
          }}
          className="space-y-3"
        >
          <Textarea
            ref={textareaRef}
            rows={3}
            maxLength={MAX_LENGTH}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            aria-label={tr("Votre commentaire", "Your comment")}
            placeholder={tr("Quel moment vous a marqué ? Notez son minutage, par exemple 04:15", "Which moment stood out? Add its time, for example 04:15")}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" isLoading={addMutation.isPending} disabled={!newComment.trim()}>{tr("Publier", "Post")}</Button>
            <Button type="button" variant="secondary" onClick={insertCurrentTime}>
              <Clock className="h-4 w-4" />
              {isThisMixLoaded
                ? <span className="tabular-nums">{tr("Insérer", "Insert")} {formatDuration(Math.floor(currentTime))}</span>
                : tr("Insérer un minutage", "Insert a time")}
            </Button>
            <span className="ml-auto text-sm text-subtle tabular-nums">{newComment.length}/{MAX_LENGTH}</span>
          </div>
        </form>
      ) : (
        <p className="text-muted">
          <Link href="/login" className="font-semibold text-white underline underline-offset-4">{tr("Connectez-vous", "Log in")}</Link>{" "}
          {tr("pour commenter ce mix.", "to comment on this mix.")}
        </p>
      )}

      {comments.length > 1 && (
        <ChipRow label={tr("Trier les commentaires", "Sort comments")}>
          <Chip selected={sortBy === "recent"} onClick={() => setSortBy("recent")}>{tr("Récents", "Recent")}</Chip>
          <Chip selected={sortBy === "popular"} onClick={() => setSortBy("popular")}>{tr("Les plus aimés", "Most liked")}</Chip>
          <Chip selected={timestampsOnly} onClick={() => setTimestampsOnly(!timestampsOnly)}>{tr("Avec minutage", "With timestamps")}</Chip>
        </ChipRow>
      )}

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : shown.length > 0 ? (
        <div className="space-y-7">
          {shown.map((comment) => <CommentItem key={comment.id} comment={comment} mixOwnerId={mix.artist.userId} actions={actions} />)}
        </div>
      ) : (
        <p className="text-muted">
          {timestampsOnly
            ? tr("Aucun commentaire ne cite un instant du mix.", "No comment mentions a moment of the mix.")
            : tr("Aucun commentaire. Lancez la discussion.", "No comments yet. Start the conversation.")}
        </p>
      )}
    </div>
  );
}
