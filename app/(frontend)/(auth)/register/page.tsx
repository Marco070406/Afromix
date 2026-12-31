"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import type { Translate } from "@/app/(frontend)/providers/i18n-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { AuthLink, AuthShell } from "@/app/(frontend)/components/auth/auth-shell";
import { PasswordInput } from "@/app/(frontend)/components/auth/password-input";
import { OptionCard } from "@/app/(frontend)/components/ui/option-card";

// Messages de validation dans la langue courante
const makeSchema = (tr: Translate) =>
  z.object({
    displayName: z.string().min(2, tr("Au moins 2 caractères", "At least 2 characters")).max(50),
    email: z.string().email(tr("Email invalide", "Invalid email")),
    password: z
      .string()
      .min(8, tr("Au moins 8 caractères", "At least 8 characters"))
      .regex(/[A-Z]/, tr("Au moins une majuscule", "At least one uppercase letter"))
      .regex(/[0-9]/, tr("Au moins un chiffre", "At least one number")),
    role: z.enum(["USER", "ARTIST"]),
  });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

export default function RegisterPage() {
  const { tr } = useI18n();
  const router = useRouter();
  const [role, setRole] = useState<"USER" | "ARTIST">("USER");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(tr)),
    defaultValues: { role: "USER" },
  });

  const handleRoleChange = (r: "USER" | "ARTIST") => {
    setRole(r);
    setValue("role", r);
  };

  const onSubmit = async (data: FormValues) => {
    try {
      const { authApi } = await import("@/app/(frontend)/lib/api/auth");
      await authApi.register(data);
      toast.success(tr("Compte créé ! Un code de vérification vous a été envoyé par e-mail.", "Account created! A verification code has been emailed to you."));
      router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) toast.error(tr("Cet email est déjà utilisé. Connectez-vous pour continuer.", "This email is already in use. Log in to continue."));
        else if (err.status === 429) toast.error(tr("Trop de tentatives, réessayez dans une minute.", "Too many attempts, try again in a minute."));
        else toast.error(tr("Impossible de créer le compte", "Could not create the account"));
      } else {
        toast.error(tr("Une erreur est survenue", "Something went wrong"));
      }
    }
  };

  return (
    <AuthShell
      title={tr("Créer un compte", "Create an account")}
      description={tr("C'est gratuit. Un code de confirmation vous sera envoyé par e-mail.", "It's free. We'll email you a confirmation code.")}
      footer={<>{tr("Déjà inscrit ?", "Already have an account?")} <AuthLink href="/login">{tr("Se connecter", "Log in")}</AuthLink></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-zinc-200">{tr("Vous êtes", "You are")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard
              name="role" value="USER" checked={role === "USER"} onSelect={() => handleRoleChange("USER")}
              title={tr("Auditeur", "Listener")} description={tr("Écouter et suivre des DJ", "Listen and follow DJs")}
            />
            <OptionCard
              name="role" value="ARTIST" checked={role === "ARTIST"} onSelect={() => handleRoleChange("ARTIST")}
              title={tr("DJ ou artiste", "DJ or artist")} description={tr("Publier vos mixes", "Publish your mixes")}
            />
          </div>
        </fieldset>
        <Input
          label={role === "ARTIST" ? tr("Nom de scène", "Stage name") : tr("Nom affiché", "Display name")}
          type="text"
          autoComplete="nickname"
          placeholder={role === "ARTIST" ? "DJ Kairo" : "Kwame"}
          error={errors.displayName?.message}
          {...register("displayName")}
        />
        <Input
          label={tr("Adresse e-mail", "Email address")}
          type="email"
          autoComplete="email"
          placeholder={tr("vous@exemple.com", "you@example.com")}
          error={errors.email?.message}
          {...register("email")}
        />
        <div>
          <PasswordInput
            label={tr("Mot de passe", "Password")}
            autoComplete="new-password"
            aria-describedby="password-rules"
            error={errors.password?.message}
            {...register("password")}
          />
          <p id="password-rules" className="mt-1.5 text-sm text-muted">
            {tr("8 caractères au moins, dont une majuscule et un chiffre.", "At least 8 characters, with one uppercase letter and one number.")}
          </p>
        </div>
        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">{tr("Créer mon compte", "Create my account")}</Button>
        <p className="text-sm text-muted">
          {tr("En créant un compte, vous acceptez nos", "By creating an account, you agree to our")}{" "}
          <Link href="/terms" className="text-white underline decoration-line-strong underline-offset-4 hover:decoration-brand">{tr("conditions générales", "terms of service")}</Link>.{" "}
          {tr("L'usage de vos données est expliqué sur la page", "How we use your data is explained on the")}{" "}
          <Link href="/privacy" className="text-white underline decoration-line-strong underline-offset-4 hover:decoration-brand">{tr("confidentialité", "privacy page")}</Link>.
        </p>
      </form>
    </AuthShell>
  );
}
