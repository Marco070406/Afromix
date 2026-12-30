"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { Button } from "@/app/(frontend)/components/ui/button";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_TOO_MANY_REQUESTS = 429;

/**
 * N'affiche l'administration qu'après la double vérification. Le serveur applique la même règle.
 * Sert aux sessions ouvertes sans ce code ; la connexion le demande déjà sur /two-factor.
 */
export function TwoFactorGate({ children }: { children: React.ReactNode }) {
  const { tr } = useI18n();
  const { user, isAdmin, refresh } = useAuth();
  const [codeSent, setCodeSent] = useState(false);

  const send = useMutation({
    mutationFn: authApi.sendTwoFactorCode,
    onSuccess: () => setCodeSent(true),
    onError: (err) => {
      // Limite atteinte : un code vient déjà de partir, il reste utilisable
      if (err instanceof ApiError && err.status === HTTP_TOO_MANY_REQUESTS) return setCodeSent(true);
      return toast.error(tr("Impossible d'envoyer le code.", "Could not send the code."));
    },
  });

  if (isAdmin) return <>{children}</>;

  const method = user?.twoFactor?.method ?? "email";
  const canEnterCode = method === "app" || codeSent;

  return (
    <section className="space-y-6">
      <div className="max-w-xl">
        <h2 className="text-2xl font-bold text-white">{tr("Double vérification", "Two-step verification")}</h2>
        <p className="mt-2 text-muted">
          {method === "app"
            ? tr("Saisissez le code de votre application pour ouvrir l'administration.", "Enter the code from your app to open administration.")
            : <>{tr("L'administration s'ouvre avec un code envoyé à", "Administration opens with a code sent to")} <span className="break-all font-semibold text-white">{user?.email}</span></>}
        </p>
      </div>
      {canEnterCode ? (
        <TwoFactorCodeForm
          method={method}
          submitLabel={tr("Vérifier", "Verify")}
          onSubmit={async (code) => {
            await authApi.verifyTwoFactor(code);
            await refresh();
          }}
        />
      ) : (
        <Button onClick={() => send.mutate()} isLoading={send.isPending}>{tr("Recevoir le code", "Send me the code")}</Button>
      )}
    </section>
  );
}
