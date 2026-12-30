"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TwoFactorSetup } from "@/app/(frontend)/components/admin/two-factor-setup";
import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Choix entre le code par e-mail et une application. Visible des administrateurs déjà vérifiés. */
export function TwoFactorSection() {
  const { tr } = useI18n();
  const { user, isAdmin, refresh } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!isAdmin) return null;

  const usesApp = user?.twoFactor?.method === "app";
  const close = async () => {
    setIsOpen(false);
    await refresh();
  };

  return (
    <Panel
      title={tr("Double vérification", "Two-step verification")}
      description={usesApp
        ? tr("Un code de votre application est demandé à chaque connexion.", "A code from your app is required at each login.")
        : tr("Un code envoyé à votre adresse e-mail est demandé à chaque connexion.", "A code sent to your email is required at each login.")}
    >
      {!isOpen && (
        <Button variant="secondary" onClick={() => setIsOpen(true)}>
          {usesApp ? tr("Revenir au code par e-mail", "Go back to email codes") : tr("Utiliser une application (plus sûr)", "Use an app (safer)")}
        </Button>
      )}
      {isOpen && !usesApp && <TwoFactorSetup onDone={close} onCancel={() => setIsOpen(false)} />}
      {isOpen && usesApp && (
        <div className="space-y-5 animate-fade-in">
          <p className="max-w-xl text-sm text-zinc-300">
            {tr(
              "L'application et les codes de secours actuels ne marcheront plus. Pour changer de téléphone, enregistrez ensuite le nouveau ici.",
              "The current app and recovery codes will stop working. To change phones, register the new one here afterwards."
            )}
          </p>
          <TwoFactorCodeForm
            method="app"
            submitLabel={tr("Retirer l'application", "Remove the app")}
            onCancel={() => setIsOpen(false)}
            onSubmit={async (code) => {
              await authApi.disableTwoFactor(code);
              toast.success(tr("Les codes arriveront par e-mail.", "Codes will arrive by email."));
              await close();
            }}
          />
        </div>
      )}
    </Panel>
  );
}
