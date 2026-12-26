"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { AuthLink, AuthShell } from "@/app/(frontend)/components/auth/auth-shell";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const makeSchema = (tr: Translate) => z.object({ email: z.email(tr("Adresse e-mail invalide", "Invalid email address")) });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

export default function ForgotPasswordPage() {
  const { tr } = useI18n();
  const [submitted, setSubmitted] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(tr)),
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await authApi.forgotPassword(data.email);
      setSubmitted(true);
    } catch {
      // La réponse est toujours la même pour éviter l'énumération
      setSubmitted(true);
    }
  };

  return (
    <AuthShell
      title={submitted ? tr("E-mail envoyé", "Email sent") : tr("Mot de passe oublié", "Forgot password")}
      description={submitted
        ? tr("Si cette adresse est enregistrée, vous recevrez un lien de réinitialisation sous peu.", "If this email is registered, you'll receive a reset link shortly.")
        : tr("Indiquez votre adresse : nous vous enverrons un lien pour choisir un nouveau mot de passe.", "Enter your email and we'll send you a link to choose a new password.")}
      footer={<AuthLink href="/login">{tr("Retour à la connexion", "Back to login")}</AuthLink>}
    >
      {!submitted && (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <Input
            label={tr("Adresse e-mail", "Email address")}
            type="email"
            autoComplete="email"
            placeholder={tr("vous@exemple.com", "you@example.com")}
            error={errors.email?.message}
            {...register("email")}
          />
          <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">{tr("Envoyer le lien", "Send link")}</Button>
        </form>
      )}
    </AuthShell>
  );
}
