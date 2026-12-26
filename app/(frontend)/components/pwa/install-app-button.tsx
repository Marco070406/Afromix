"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, Share, MonitorDown } from "lucide-react";
import { toast } from "sonner";
import { initPwa, promptInstall, useInstallMode } from "@/app/(frontend)/lib/pwa";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { cn } from "@/app/(frontend)/lib/utils";

/** Monté une fois dans le layout : capture l'invite d'installation et enregistre le service worker. */
export function PwaInit() {
  useEffect(() => {
    initPwa();
  }, []);
  return null;
}

type Variant = "sidebar" | "sidebar-collapsed" | "menu" | "card";

/**
 * Bouton « Installer l'app ». Invite native quand le navigateur la propose (Chrome, Edge,
 * Android) ; instructions pas à pas sur iPhone/iPad et Mac Safari ; masqué si l'app est
 * déjà installée ou si le navigateur ne permet pas l'installation.
 */
export function InstallAppButton({ variant, onDone }: { variant: Variant; onDone?: () => void }) {
  const { tr } = useI18n();
  const mode = useInstallMode();
  const [showHelp, setShowHelp] = useState(false);

  if (mode === "installed" || mode === "unavailable") return null;

  const label = tr("Installer l'app", "Install the app");

  const handleClick = async () => {
    if (mode === "prompt") {
      const accepted = await promptInstall();
      if (accepted) toast.success(tr("AfroMix est installé sur votre appareil !", "AfroMix is installed on your device!"));
      onDone?.();
    } else {
      setShowHelp(true);
    }
  };

  const button =
    variant === "card" ? (
      <Button onClick={handleClick}>
        <Download className="h-4 w-4" />
        {label}
      </Button>
    ) : variant === "sidebar-collapsed" ? (
      <button
        type="button"
        onClick={handleClick}
        title={label}
        aria-label={label}
        className="h-10 w-10 mx-auto rounded-xl bg-surface hover:bg-surface-2 border border-line flex items-center justify-center text-brand transition-colors"
      >
        <Download className="h-4 w-4" />
      </button>
    ) : (
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "w-full flex items-center gap-3 rounded-xl border text-left transition-colors",
          variant === "menu" ? "px-3 py-3 bg-surface-2 border-line-strong" : "px-3 py-2.5 bg-surface border-line hover:bg-surface-2"
        )}
      >
        <span className="h-9 w-9 rounded-lg bg-brand-gradient flex items-center justify-center flex-shrink-0">
          <Download className="h-4 w-4 text-white" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-white">{label}</span>
          <span className="block text-xs text-subtle truncate">
            {tr("Accès direct depuis votre écran d'accueil", "One tap from your home screen")}
          </span>
        </span>
      </button>
    );

  return (
    <>
      {button}
      {showHelp && <InstallHelp mode={mode} onClose={() => { setShowHelp(false); onDone?.(); }} />}
    </>
  );
}

function InstallHelp({ mode, onClose }: { mode: "ios" | "macos-safari" | "prompt"; onClose: () => void }) {
  const { tr } = useI18n();

  const steps =
    mode === "ios"
      ? [
          { icon: Share, text: tr("Touchez le bouton Partager en bas de Safari.", "Tap the Share button at the bottom of Safari.") },
          { icon: PlusSquare, text: tr("Choisissez « Sur l'écran d'accueil ».", "Choose “Add to Home Screen”.") },
          { icon: Download, text: tr("Touchez « Ajouter » : AfroMix apparaît parmi vos apps.", "Tap “Add”: AfroMix appears with your apps.") },
        ]
      : [
          { icon: MonitorDown, text: tr("Dans la barre de menus de Safari, ouvrez « Fichier ».", "In Safari's menu bar, open “File”.") },
          { icon: PlusSquare, text: tr("Choisissez « Ajouter au Dock ».", "Choose “Add to Dock”.") },
          { icon: Download, text: tr("Confirmez : AfroMix s'ouvre comme une application.", "Confirm: AfroMix opens like an app.") },
        ];

  return (
    <Modal title={tr("Installer AfroMix", "Install AfroMix")} onClose={onClose} size="sm">
      <ol className="space-y-5">
        {steps.map(({ icon: Icon, text }, i) => (
          <li key={text} className="flex items-center gap-4">
            <span aria-hidden className="type-poster w-6 flex-shrink-0 text-4xl text-white">{i + 1}</span>
            <span className="flex-1 text-zinc-200">{text}</span>
            <Icon aria-hidden className="h-5 w-5 flex-shrink-0 text-muted" />
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-muted">
        {tr("L'installation est gratuite et se fait depuis le navigateur, sans boutique d'applications.", "Installing is free and happens in your browser, no app store needed.")}
      </p>
    </Modal>
  );
}

/** Section des réglages : toujours visible, adaptée à l'état d'installation. */
export function InstallAppSection() {
  const { tr } = useI18n();
  const mode = useInstallMode();

  return (
    <Panel
      title={tr("Application AfroMix", "AfroMix app")}
      description={tr("Lancement depuis l'écran d'accueil, en plein écran.", "Launch from your home screen, full screen.")}
    >
      {mode === "installed" ? (
        <p className="text-sm text-emerald-400">{tr("AfroMix est installé sur cet appareil.", "AfroMix is installed on this device.")}</p>
      ) : mode === "unavailable" ? (
        <p className="max-w-[60ch] text-sm text-muted">
          {tr(
            "Ce navigateur ne propose pas l'installation. Ouvrez AfroMix dans Chrome, Edge (ordinateur, Android) ou Safari (iPhone, iPad, Mac).",
            "This browser doesn't offer installation. Open AfroMix in Chrome, Edge (desktop, Android) or Safari (iPhone, iPad, Mac)."
          )}
        </p>
      ) : (
        <InstallAppButton variant="card" />
      )}
    </Panel>
  );
}
