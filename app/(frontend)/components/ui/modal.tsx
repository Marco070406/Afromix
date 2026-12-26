"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useDialogFocus } from "@/app/(frontend)/hooks/use-dialog-focus";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

const WIDTHS = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl" } as const;

interface ModalProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  size?: keyof typeof WIDTHS;
  /** Image pleine largeur au-dessus du titre */
  media?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Fenêtre modale commune : feuille qui monte du bas sur téléphone, centrée sur ordinateur.
 * Le parent ne la rend que lorsqu'elle est ouverte.
 */
export function Modal({ title, description, onClose, size = "md", media, children }: ModalProps) {
  const { tr } = useI18n();
  const titleId = useId();
  const dialogRef = useDialogFocus<HTMLDivElement>(true, onClose);

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 animate-fade-in sm:items-center sm:p-6"
      // mousedown sur le fond seulement : sélectionner du texte jusqu'au bord ne ferme rien
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line-strong bg-surface text-white shadow-2xl shadow-black/60 outline-none",
          "animate-slide-up sm:max-h-[86dvh] sm:rounded-3xl sm:animate-scale-in",
          WIDTHS[size]
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={tr("Fermer", "Close")}
          className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-surface/85 text-muted hover:bg-surface-3 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="overflow-y-auto overscroll-contain pb-safe">
          {media}
          <div className="p-5 sm:p-7">
            <header className={cn("mb-6", !media && "pr-12")}>
              <h2 id={titleId} className="break-words text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h2>
              {description && <p className="mt-1.5 max-w-[60ch] text-pretty text-sm text-muted">{description}</p>}
            </header>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
