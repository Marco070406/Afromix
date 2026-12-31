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
  const method = searchParams.get("method") === "app" ? "app" : "email";

  const description = () => {
    if (method === "app") return tr("Ouvrez votre application d'authentification et saisissez le code affiché pour AfroMix.", "Open your authenticator app and enter the code shown for AfroMix.");
    if (searchParams.get("sent") === "0") return tr("L'e-mail avec votre code n'a pas pu partir. Attendez une minute, puis choisissez « Renvoyer le code ».", "We couldn't send your code by email. Wait a minute, then choose “Resend code”.");
    return tr("Saisissez le code à 6 chiffres envoyé à votre adresse e-mail. Il expire au bout de 10 minutes : pensez à vérifier vos spams.", "Enter the 6-digit code sent to your email. It expires after 10 minutes: check your spam folder.");
  };

  return (
    <AuthShell
      title={tr("Double vérification", "Two-step verification")}
      description={description()}
      footer={<AuthLink href="/login">{tr("Retour à la connexion", "Back to login")}</AuthLink>}
    >
      <TwoFactorCodeForm
        submitLabel={tr("Se connecter", "Log in")}
        method={method}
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
