"use client";

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_TOO_MANY_REQUESTS = 429;
const RESEND_COOLDOWN_S = 60;

/** Renvoi du code de connexion par e-mail, possible une fois par minute. */
export function ResendLoginCode() {
  const { tr } = useI18n();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_S);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = useMutation({
    mutationFn: authApi.sendTwoFactorCode,
    onSuccess: () => toast.success(tr("Nouveau code envoyé.", "New code sent.")),
    onError: (err) =>
      toast.error(
        err instanceof ApiError && err.status === HTTP_TOO_MANY_REQUESTS
          ? tr("Trop de demandes. Utilisez le dernier code reçu ou réessayez plus tard.", "Too many requests. Use the last code you received or try again later.")
          : tr("Impossible d'envoyer le code.", "Could not send the code.")
      ),
    onSettled: () => setCooldown(RESEND_COOLDOWN_S),
  });

  return (
    <button
      type="button"
      onClick={() => resend.mutate()}
      disabled={cooldown > 0 || resend.isPending}
      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-subtle disabled:no-underline"
    >
      <RotateCw className="h-3.5 w-3.5" />
      {cooldown > 0 ? tr(`Renvoyer le code dans ${cooldown} s`, `Resend code in ${cooldown}s`) : tr("Renvoyer le code", "Resend code")}
    </button>
  );
}
