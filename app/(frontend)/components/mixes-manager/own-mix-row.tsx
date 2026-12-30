"use client";

import Image from "next/image";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Music, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/app/(frontend)/components/ui/button";
import { OWN_MIXES_KEY } from "@/app/(frontend)/hooks/use-own-mixes";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { cn, genreLabel, playsLabel } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import type { OwnMix } from "@/types/api";

const STATUS: Record<string, { fr: string; en: string; className: string }> = {
  PUBLISHED: { fr: "En ligne", en: "Live", className: "bg-emerald-500/15 text-emerald-300" },
  REMOVED: { fr: "Retiré par la modération", en: "Removed by moderators", className: "bg-red-500/15 text-red-300" },
};
const DRAFT = { fr: "Brouillon", en: "Draft", className: "bg-white/10 text-zinc-200" };

export function OwnMixRow({ mix, onDelete }: { mix: OwnMix; onDelete: () => void }) {
  const { tr, language } = useI18n();
  const queryClient = useQueryClient();
  const isPublished = mix.status === "PUBLISHED";
  const canPublish = !isPublished && mix.status !== "REMOVED" && mix.hasAudio;
  const status = STATUS[mix.status] ?? DRAFT;

  const publish = useMutation({
    mutationFn: () => mixesApi.update(mix.id, { status: "PUBLISHED" }),
    onSuccess: () => {
      toast.success(tr("Mix publié", "Mix published"));
      void queryClient.invalidateQueries({ queryKey: OWN_MIXES_KEY });
    },
    onError: () => toast.error(tr("Publication impossible. Réessayez.", "Could not publish the mix. Try again.")),
  });

  return (
    <li className="flex flex-wrap items-center gap-4 border-t border-line py-4 sm:flex-nowrap">
      <span className="relative flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-3">
        {mix.coverUrl ? <Image src={mix.coverUrl} alt="" fill sizes="64px" className="object-cover" /> : <Music aria-hidden className="h-6 w-6 text-subtle" />}
      </span>
      <div className="min-w-0 flex-1 basis-40">
        {isPublished ? (
          <Link href={`/mixes/${mix.slug}`} className="block truncate font-semibold text-white underline-offset-4 hover:underline">{mix.title}</Link>
        ) : (
          <p className="truncate font-semibold text-white">{mix.title}</p>
        )}
        <p className="mt-0.5 text-sm text-muted">{genreLabel(mix.genre, language)}{isPublished && `, ${playsLabel(mix.playCount, language)}`}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 font-semibold", status.className)}>{tr(status.fr, status.en)}</span>
          {!mix.hasAudio && <span className="text-muted">{tr("Sans audio", "No audio")}</span>}
        </p>
      </div>
      <div className="flex w-full flex-shrink-0 items-center gap-2 sm:w-auto">
        {canPublish && <Button size="sm" isLoading={publish.isPending} onClick={() => publish.mutate()}>{tr("Publier", "Publish")}</Button>}
        <Link href={`/dashboard/mixes/${mix.id}`} aria-label={tr(`Modifier ${mix.title}`, `Edit ${mix.title}`)} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Pencil className="h-4 w-4" />
          {tr("Modifier", "Edit")}
        </Link>
        <button
          type="button"
          onClick={onDelete}
          aria-label={tr(`Supprimer ${mix.title}`, `Delete ${mix.title}`)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-subtle hover:bg-red-500/10 hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
