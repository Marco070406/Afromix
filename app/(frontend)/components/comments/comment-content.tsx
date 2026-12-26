"use client";

import { Play } from "lucide-react";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const TIMESTAMP = /\b(\d{1,2}:\d{2}(?::\d{2})?)\b/;

/** Vrai si le commentaire cite au moins un instant du mix. */
export function hasTimestamp(content: string): boolean {
  return TIMESTAMP.test(content);
}

function toSeconds(label: string): number {
  return label.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

interface CommentContentProps {
  content: string;
  onTimestampClick: (seconds: number, label: string) => void;
}

/** Texte d'un commentaire, où chaque instant cité (04:20, 01:15:30) devient un bouton de lecture. */
export function CommentContent({ content, onTimestampClick }: CommentContentProps) {
  const { tr } = useI18n();
  // split avec un groupe capturant : les positions impaires sont les instants
  return (
    <p className="max-w-[68ch] whitespace-pre-wrap break-words leading-relaxed text-zinc-200">
      {content.split(TIMESTAMP).map((part, i) =>
        i % 2 === 0 ? part : (
          <button
            key={i}
            type="button"
            onClick={() => onTimestampClick(toSeconds(part), part)}
            aria-label={tr(`Écouter à ${part}`, `Play at ${part}`)}
            className="hit-area mx-0.5 inline-flex items-center gap-1 rounded-md bg-brand/20 px-1.5 py-0.5 text-sm font-semibold text-purple-200 tabular-nums hover:bg-brand/35 hover:text-white"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            {part}
          </button>
        )
      )}
    </p>
  );
}
