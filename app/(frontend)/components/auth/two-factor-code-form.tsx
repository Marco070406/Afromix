"use client";

import { useState } from "react";
import { ResendLoginCode } from "@/app/(frontend)/components/auth/resend-login-code";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import type { TwoFactorMethod } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;
const CODE_LENGTH = 6;

interface TwoFactorCodeFormProps {
  /** « email » propose le renvoi du code, « app » la saisie d'un code de secours */
  method: TwoFactorMethod;
  submitLabel: string;
  /** Envoie le code au serveur ; une erreur est affichée sous le champ */
  onSubmit: (code: string) => Promise<void>;
  /** Premier code d'une application : les codes de secours n'existent pas encore */
  isSetup?: boolean;
  /** Mot de passe trop ancien : il faut recommencer la connexion */
  onExpired?: () => void;
  onCancel?: () => void;
}

/** Saisie du second code d'un administrateur : reçu par e-mail, de son application ou de secours. */
export function TwoFactorCodeForm({ method, submitLabel, onSubmit, isSetup, onExpired, onCancel }: TwoFactorCodeFormProps) {
  const { tr } = useI18n();
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(undefined);
    try {
      await onSubmit(code);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === HTTP_UNAUTHORIZED && onExpired) return onExpired();
      setCode("");
      if (status === HTTP_BAD_REQUEST) {
        if (useRecovery) setError(tr("Code de secours incorrect ou déjà utilisé.", "Wrong or already used recovery code."));
        else if (method === "email") setError(tr("Code incorrect ou expiré. Utilisez le dernier code reçu.", "Wrong or expired code. Use the last code you received."));
        else setError(tr("Code incorrect ou déjà utilisé. Attendez le suivant.", "Wrong or already used code. Wait for the next one."));
      } else if (status === HTTP_TOO_MANY_REQUESTS) {
        setError(tr("Trop d'essais. Réessayez dans 15 minutes.", "Too many attempts. Try again in 15 minutes."));
      } else {
        setError(tr("Une erreur est survenue. Réessayez.", "Something went wrong. Please try again."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const toggleRecovery = () => {
    setUseRecovery((value) => !value);
    setCode("");
    setError(undefined);
  };

  return (
    <form onSubmit={submit} className="max-w-md space-y-5">
      {useRecovery ? (
        <Input
          key="recovery"
          label={tr("Code de secours", "Recovery code")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          placeholder="ABCD-EFGH-IJKL-MNOP"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error}
        />
      ) : (
        <Input
          key="code"
          label={tr("Code à 6 chiffres", "6-digit code")}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
          error={error}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" isLoading={submitting} disabled={code.trim().length < CODE_LENGTH}>{submitLabel}</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>{tr("Annuler", "Cancel")}</Button>}
      </div>
      {method === "email" && <ResendLoginCode />}
      {method === "app" && !isSetup && (
        <button type="button" onClick={toggleRecovery} className="min-h-11 text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-white">
          {useRecovery
            ? tr("Utiliser l'application d'authentification", "Use the authenticator app")
            : tr("Téléphone perdu ? Utiliser un code de secours", "Lost your phone? Use a recovery code")}
        </button>
      )}
    </form>
  );
}
