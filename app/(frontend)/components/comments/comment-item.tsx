"use client";

import { useState } from "react";
import { Heart, Pencil, Trash2 } from "lucide-react";
import type { CommentDto } from "@/types/api";
import { CommentContent } from "@/app/(frontend)/components/comments/comment-content";
import { ReportButton } from "@/app/(frontend)/components/reports/report-button";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { timeAgo } from "@/app/(frontend)/lib/utils";

export interface CommentActions {
  onTimestampClick: (seconds: number, label: string) => void;
  onLike: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, text: string) => Promise<unknown>;
  onReply: (parentId: string, text: string) => Promise<unknown>;
  /** Prévient le visiteur non connecté ; vrai s'il peut continuer */
  requireLogin: () => boolean;
}

interface CommentItemProps {
  comment: CommentDto;
  /** Compte du DJ du mix, signalé dans la discussion */
  mixOwnerId: string;
  actions: CommentActions;
  isReply?: boolean;
}

type OpenForm = "edit" | "reply" | null;

export function CommentItem({ comment, mixOwnerId, actions, isReply = false }: CommentItemProps) {
  const { tr, language } = useI18n();
  const { user, isAdmin } = useAuth();
  const [form, setForm] = useState<OpenForm>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const isAuthor = user?.id === comment.user.id;
  const name = comment.user.displayName;

  const open = (next: OpenForm, initial = "") => {
    setForm(next);
    setText(initial);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      await (form === "edit" ? actions.onEdit(comment.id, value) : actions.onReply(comment.id, value));
      open(null);
    } catch {
      // L'erreur est déjà affichée par la mutation ; le texte saisi reste en place
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    const question = isReply ? tr("Supprimer cette réponse ?", "Delete this reply?") : tr("Supprimer ce commentaire ?", "Delete this comment?");
    if (confirm(question)) actions.onDelete(comment.id);
  };

  return (
    <article className="group flex gap-3 sm:gap-4">
      <Avatar src={comment.user.avatarUrl} name={name} size={40} className={isReply ? "h-8 w-8 text-xs" : undefined} />
      <div className="min-w-0 flex-1">
        <header className="flex min-h-8 flex-wrap items-center gap-x-2">
          <span className="font-semibold text-white">{name}</span>
          {mixOwnerId === comment.user.id && <span className="rounded-md bg-gold px-1.5 text-xs font-bold text-black">DJ</span>}
          <span className="text-sm text-subtle">{timeAgo(comment.createdAt, language)}</span>
        </header>

        {form === "edit" ? (
          <form onSubmit={submit} className="mt-1 space-y-2">
            <Textarea autoFocus rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label={tr("Modifier le commentaire", "Edit comment")} />
            <div className="flex gap-2">
              <Button type="submit" size="sm" isLoading={saving} disabled={!text.trim()}>{tr("Enregistrer", "Save")}</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => open(null)}>{tr("Annuler", "Cancel")}</Button>
            </div>
          </form>
        ) : (
          <CommentContent content={comment.content} onTimestampClick={actions.onTimestampClick} />
        )}

        <div className="mt-1 flex min-h-9 flex-wrap items-center gap-x-4 text-sm font-medium text-muted">
          {!isReply && (
            <>
              <button type="button" onClick={() => actions.onLike(comment.id)} className="hit-area inline-flex items-center gap-1.5 hover:text-white active:scale-95">
                <Heart className={comment.likeCount > 0 ? "h-4 w-4 fill-brand-2 text-brand-2" : "h-4 w-4"} />
                {tr("J'aime", "Like")}
                {comment.likeCount > 0 && <span className="tabular-nums">{comment.likeCount}</span>}
              </button>
              <button
                type="button"
                aria-expanded={form === "reply"}
                onClick={() => actions.requireLogin() && open(form === "reply" ? null : "reply")}
                className="hit-area hover:text-white"
              >
                {tr("Répondre", "Reply")}
              </button>
            </>
          )}
          {isAuthor && !isReply && (
            <button type="button" onClick={() => open("edit", comment.content)} aria-label={tr("Modifier", "Edit")} title={tr("Modifier", "Edit")} className="hit-area reveal-on-hover p-1 hover:text-white">
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {(isAuthor || isAdmin) && (
            <button type="button" onClick={remove} aria-label={tr("Supprimer", "Delete")} title={tr("Supprimer", "Delete")} className="hit-area reveal-on-hover p-1 hover:text-red-400">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {!isAuthor && (
            <ReportButton compact targetType="COMMENT" targetId={comment.id} targetLabel={comment.content} ownerId={comment.user.id} />
          )}
        </div>

        {form === "reply" && (
          <form onSubmit={submit} className="mt-2 flex items-start gap-2">
            <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={tr(`Répondre à ${name}`, `Reply to ${name}`)} placeholder={tr(`Répondre à ${name}`, `Reply to ${name}`)} />
            <Button type="submit" isLoading={saving} disabled={!text.trim()}>{tr("Répondre", "Reply")}</Button>
          </form>
        )}

        {(comment.replies?.length ?? 0) > 0 && (
          <div className="mt-3 space-y-4 border-l border-line pl-4 sm:pl-5">
            {comment.replies!.map((reply) => (
              <CommentItem key={reply.id} comment={reply} mixOwnerId={mixOwnerId} actions={actions} isReply />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
