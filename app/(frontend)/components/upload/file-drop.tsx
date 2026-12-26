"use client";

import { useState } from "react";
import { cn } from "@/app/(frontend)/lib/utils";

interface FileDropProps {
  accept: string;
  title: React.ReactNode;
  hint?: React.ReactNode;
  buttonLabel: string;
  preview?: React.ReactNode;
  onFile: (file: File) => void;
}

/** Zone d'envoi : on y dépose un fichier, ou on ouvre le sélecteur (souris ou clavier). */
export function FileDrop({ accept, title, hint, buttonLabel, preview, onFile }: FileDropProps) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-start gap-5 rounded-2xl border border-dashed p-6 transition-colors duration-200 sm:flex-row sm:items-center sm:p-8",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-purple-400",
        over ? "border-brand bg-brand/10" : "border-white/25 hover:border-white/50 hover:bg-white/[0.03]"
      )}
    >
      {preview}
      <span className="min-w-0 flex-1">
        <span className="block break-words text-lg font-semibold text-white">{title}</span>
        {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      </span>
      <span className="inline-flex h-11 flex-shrink-0 items-center rounded-full border border-line-strong bg-surface-2 px-5 text-sm font-semibold text-white">{buttonLabel}</span>
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permet de reprendre le même fichier
          if (file) onFile(file);
        }}
      />
    </label>
  );
}
