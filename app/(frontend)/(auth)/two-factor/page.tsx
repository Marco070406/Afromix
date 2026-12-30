"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AuthLink, AuthShell } from "@/app/(frontend)/components/auth/auth-shell";
import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { safePath } from "@/app/(frontend)/lib/safe-path";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

function TwoFactorContent() {
  const { tr } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();

  return (
    <AuthShell
      title={tr("Double vérification", "Two-step verification")}
      description={tr("Ouvrez votre application d'authentification et saisissez le code affiché pour AfroMix.", "Open your authenticator app and enter the code shown for AfroMix.")}
      footer={<AuthLink href="/login">{tr("Retour à la connexion", "Back to login")}</AuthLink>}
    >
      <TwoFactorCodeForm
        submitLabel={tr("Se connecter", "Log in")}
        allowRecovery
        onSubmit={async (code) => {
          await authApi.verifyTwoFactor(code);
          await refresh();
          toast.success(tr("Connexion réussie !", "Logged in!"));
          router.push(safePath(searchParams.get("from"), "/admin"));
        }}
        onExpired={() => {
          toast.info(tr("Délai dépassé : saisissez à nouveau votre mot de passe.", "Timed out: please enter your password again."));
          router.push("/login");
        }}
      />
    </AuthShell>
  );
}

export default function TwoFactorPage() {
  return (
    <Suspense>
      <TwoFactorContent />
    </Suspense>
  );
}
