"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Fenêtres ouvertes, de la plus ancienne à la plus récente : seule la dernière reçoit le clavier. */
let openDialogs: readonly HTMLElement[] = [];

function keepFocusInside(dialog: HTMLElement, e: KeyboardEvent): void {
  const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
  const active = document.activeElement;
  if (items.length === 0) {
    e.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const outside = !dialog.contains(active);
  if (e.shiftKey && (outside || active === first || active === dialog)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (outside || active === last)) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Clavier d'une fenêtre modale : place le focus dedans, l'y garde avec Tab, ferme avec Échap
 * et le rend à l'élément d'origine à la fermeture. À poser sur l'élément `role="dialog"`.
 */
export function useDialogFocus<T extends HTMLElement>(isOpen: boolean, onClose: () => void): RefObject<T | null> {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    const dialog = ref.current;
    if (!isOpen || !dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    openDialogs = [...openDialogs, dialog];
    if (!dialog.contains(opener)) dialog.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      // Touche déjà traitée par une liste déroulante ouverte dans la fenêtre
      if (e.defaultPrevented) return;
      if (openDialogs[openDialogs.length - 1] !== dialog) return;
      if (e.key === "Escape") closeRef.current();
      else if (e.key === "Tab") keepFocusInside(dialog, e);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      openDialogs = openDialogs.filter((d) => d !== dialog);
      opener?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  return ref;
}
