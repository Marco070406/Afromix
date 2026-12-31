"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AuthLink, AuthShell } from "@/app/(frontend)/components/auth/auth-shell";
import { PasswordInput } from "@/app/(frontend)/components/auth/password-input";
import { Button } from "@/app/(frontend)/components/ui/button";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_BAD_REQUEST = 400;
const HTTP_TOO_MANY_REQUESTS = 429;

// Mêmes règles qu'à l'inscription et que sur le serveur
const makeSchema = (tr: Translate) =>
  z
    .object({
      password: z
        .string()
        .min(8, tr("Au moins 8 caractères", "At least 8 characters"))
        .regex(/[A-Z]/, tr("Au moins une majuscule", "At least one uppercase letter"))
        .regex(/[0-9]/, tr("Au moins un chiffre", "At least one number")),
      confirmation: z.string(),
    })
    .refine((values) => values.password === values.confirmation, {
      path: ["confirmation"],
      message: tr("Les deux mots de passe sont différents", "The two passwords don't match"),
    });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

function ResetPasswordContent() {
  const { tr } = useI18n();
  const router = useRouter();
  const token = useSearchParams().get("token");
  const { refresh } = useAuth();
  const [linkRefused, setLinkRefused] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(tr)),
  });

  if (!token || linkRefused) {
    return (
      <AuthShell
        title={tr("Lien expiré", "Link expired")}
        description={tr("Ce lien n'est plus valable : il dure une heure et ne sert qu'une fois.", "This link is no longer valid: it lasts one hour and can only be used once.")}
        footer={<AuthLink href="/login">{tr("Retour à la connexion", "Back to login")}</AuthLink>}
      >
        <AuthLink href="/forgot-password">{tr("Demander un nouveau lien", "Request a new link")}</AuthLink>
      </AuthShell>
    );
  }

  const onSubmit = async ({ password }: FormValues) => {
    try {
      await authApi.resetPassword(token, password);
      await refresh();
      toast.success(tr("Mot de passe changé. Connectez-vous avec le nouveau.", "Password changed. Log in with the new one."));
      router.replace("/login");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : null;
      if (status === HTTP_BAD_REQUEST) setLinkRefused(true);
      else if (status === HTTP_TOO_MANY_REQUESTS) toast.error(tr("Trop de tentatives. Réessayez dans quelques minutes.", "Too many attempts. Try again in a few minutes."));
      else toast.error(tr("Impossible de changer le mot de passe.", "Could not change the password."));
    }
  };

  return (
    <AuthShell
      title={tr("Nouveau mot de passe", "New password")}
      description={tr("Vos autres appareils seront déconnectés.", "Your other devices will be logged out.")}
      footer={<AuthLink href="/login">{tr("Retour à la connexion", "Back to login")}</AuthLink>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <PasswordInput
            label={tr("Nouveau mot de passe", "New password")}
            autoComplete="new-password"
            aria-describedby="password-rules"
            error={errors.password?.message}
            {...register("password")}
          />
          <p id="password-rules" className="mt-1.5 text-sm text-muted">
            {tr("8 caractères au moins, dont une majuscule et un chiffre.", "At least 8 characters, with one uppercase letter and one number.")}
          </p>
        </div>
        <PasswordInput
          label={tr("Confirmer le mot de passe", "Confirm password")}
          autoComplete="new-password"
          error={errors.confirmation?.message}
          {...register("confirmation")}
        />
        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">{tr("Changer le mot de passe", "Change password")}</Button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordContent />
    </Suspense>
  );
}
