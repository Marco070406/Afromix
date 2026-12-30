"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { RecoveryCodes } from "@/app/(frontend)/components/admin/recovery-codes";
import { PasswordInput } from "@/app/(frontend)/components/auth/password-input";
import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { Button } from "@/app/(frontend)/components/ui/button";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_FORBIDDEN = 403;
const HTTP_CONFLICT = 409;
const HTTP_TOO_MANY_REQUESTS = 429;
const QR_SIZE = 240;

interface TwoFactorSetupProps {
  onDone: () => void;
  onCancel: () => void;
}

/** Passage à une application en trois étapes : mot de passe, QR code et premier code, codes de secours. */
export function TwoFactorSetup({ onDone, onCancel }: TwoFactorSetupProps) {
  const { tr } = useI18n();
  const [password, setPassword] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>();

  const setup = useMutation({
    mutationFn: async () => (await authApi.setupTwoFactor(password)).data,
    onSuccess: () => setPassword(""),
    onError: (err) => {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === HTTP_CONFLICT) return onDone(); // déjà activée ailleurs : l'affichage se met à jour
      if (status === HTTP_FORBIDDEN) return toast.error(tr("Mot de passe incorrect.", "Incorrect password."));
      if (status === HTTP_TOO_MANY_REQUESTS) return toast.error(tr("Trop d'essais. Réessayez dans 15 minutes.", "Too many attempts. Try again in 15 minutes."));
      return toast.error(tr("Une erreur est survenue. Réessayez.", "Something went wrong. Please try again."));
    },
  });

  if (recoveryCodes) return <RecoveryCodes codes={recoveryCodes} onDone={onDone} />;

  if (!setup.data) {
    return (
      <section className="max-w-xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">{tr("Utiliser une application", "Use an app")}</h2>
          <p className="mt-2 text-pretty text-muted">
            {tr(
              "Le code s'affichera sur votre téléphone au lieu d'arriver par e-mail. Installez une application d'authentification sur votre téléphone (Google Authenticator, Microsoft Authenticator, 2FAS…), puis confirmez votre mot de passe.",
              "The code will show on your phone instead of arriving by email. Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 2FAS…), then confirm your password."
            )}
          </p>
        </div>
        <form className="max-w-md space-y-5" onSubmit={(e) => { e.preventDefault(); setup.mutate(); }}>
          <PasswordInput
            label={tr("Mot de passe", "Password")}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!password} isLoading={setup.isPending}>{tr("Continuer", "Continue")}</Button>
            <Button type="button" variant="ghost" onClick={onCancel} disabled={setup.isPending}>{tr("Annuler", "Cancel")}</Button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="max-w-xl">
        <h2 className="text-2xl font-bold text-white">{tr("Scannez ce code avec l'application", "Scan this code with the app")}</h2>
        <p className="mt-2 text-pretty text-muted">{tr("Puis saisissez le code à 6 chiffres qu'elle affiche.", "Then enter the 6-digit code it shows.")}</p>
      </div>
      <div className="grid items-start gap-8 md:grid-cols-[auto_1fr]">
        <Image
          src={setup.data.qrCode}
          alt={tr("QR code à scanner avec l'application d'authentification", "QR code to scan with the authenticator app")}
          width={QR_SIZE}
          height={QR_SIZE}
          unoptimized
          className="rounded-2xl"
        />
        <div className="min-w-0 space-y-6">
          <div>
            <p className="text-sm text-muted">{tr("Impossible de scanner ? Saisissez cette clé dans l'application :", "Can't scan it? Enter this key in the app:")}</p>
            <p className="mt-1 break-all font-mono text-sm text-white">{setup.data.secret.match(/.{1,4}/g)?.join(" ")}</p>
          </div>
          <TwoFactorCodeForm
            method="app"
            isSetup
            submitLabel={tr("Activer", "Turn on")}
            onCancel={onCancel}
            onSubmit={async (code) => setRecoveryCodes((await authApi.enableTwoFactor(code)).data.recoveryCodes)}
          />
        </div>
      </div>
    </section>
  );
}
