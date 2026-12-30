"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { safePath } from "@/app/(frontend)/lib/safe-path";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { AuthLink, AuthShell } from "@/app/(frontend)/components/auth/auth-shell";
import { PasswordInput } from "@/app/(frontend)/components/auth/password-input";
import { useI18n, type Translate } from "@/app/(frontend)/providers/i18n-provider";

const makeSchema = (tr: Translate) =>
  z.object({
    email: z.string().email(tr("Adresse e-mail invalide", "Invalid email address")),
    password: z.string().min(1, tr("Mot de passe requis", "Password required")),
  });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

export default function LoginPage() {
  const { tr } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(makeSchema(tr)) });

  const onSubmit = async (data: FormValues) => {
    try {
      const { role, twoFactorRequired } = await login(data.email, data.password);
      // Sans page demandée, un administrateur arrive sur l'administration, où la protection s'active
      const from = safePath(searchParams.get("from"), role === "ADMIN" ? "/admin" : "/");
      if (twoFactorRequired) {
        router.push(`/two-factor?from=${encodeURIComponent(from)}`);
        return;
      }
      toast.success(tr("Connexion réussie !", "Logged in!"));
      router.push(from);
    } catch (err) {
      if (err instanceof ApiError) {
        const details = err.details as { code?: string } | undefined;
        if (err.status === 401) toast.error(tr("Email ou mot de passe incorrect", "Incorrect email or password"));
        else if (err.status === 403 && details?.code === "EMAIL_NOT_VERIFIED") {
          toast.info(tr("Confirmez d'abord votre adresse : un code vient de vous être envoyé.", "Please confirm your email first: a code has just been sent to you."));
          router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
        }
        else if (err.status === 403) toast.error(tr("Compte suspendu", "Account suspended"));
        else if (err.status === 429) toast.error(tr("Trop de tentatives, réessayez dans une minute.", "Too many attempts, try again in a minute."));
        else toast.error(tr("Impossible de se connecter", "Could not log in"));
      } else {
        toast.error(tr("Une erreur est survenue", "Something went wrong"));
      }
    }
  };

  return (
    <AuthShell
      title={tr("Connexion", "Log in")}
      description={tr("Retrouvez vos mixes, vos playlists et les DJ que vous suivez.", "Get back to your mixes, playlists and the DJs you follow.")}
      footer={<>{tr("Pas encore de compte ?", "No account yet?")} <AuthLink href="/register">{tr("S'inscrire gratuitement", "Sign up for free")}</AuthLink></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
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
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Link href="/forgot-password" className="mt-1 inline-block py-2 text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-white">
            {tr("Mot de passe oublié ?", "Forgot password?")}
          </Link>
        </div>
        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">{tr("Se connecter", "Log in")}</Button>
      </form>
    </AuthShell>
  );
}
