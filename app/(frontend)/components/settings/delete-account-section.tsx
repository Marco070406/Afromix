"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { PasswordInput } from "@/app/(frontend)/components/auth/password-input";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;

/** Suppression définitive du compte par son titulaire. Masquée aux visiteurs et aux administrateurs. */
export function DeleteAccountSection() {
  const { tr } = useI18n();
  const { user, isArtist, logout, refresh } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");

  const close = () => {
    setIsOpen(false);
    setPassword("");
  };

  const mutation = useMutation({
    mutationFn: () => authApi.deleteAccount(password),
    onSuccess: async () => {
      toast.success(tr("Votre compte a été supprimé.", "Your account has been deleted."));
      router.push("/");
      // Les cookies sont déjà effacés par le serveur : ceci vide l'état local
      await logout().catch(refresh);
    },
    onError: (err) => {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === HTTP_FORBIDDEN) return toast.error(tr("Mot de passe incorrect.", "Incorrect password."));
      if (status === HTTP_TOO_MANY_REQUESTS) {
        return toast.error(tr("Trop d'essais. Réessayez dans 15 minutes.", "Too many attempts. Try again in 15 minutes."));
      }
      return toast.error(tr("Suppression impossible. Réessayez.", "Could not delete the account. Try again."));
    },
  });

  if (!user || user.role === "ADMIN") return null;

  return (
    <Panel title={tr("Supprimer mon compte", "Delete my account")} description={tr("Cette action est définitive.", "This cannot be undone.")}>
      {!isOpen ? (
        <Button variant="danger" onClick={() => setIsOpen(true)}>{tr("Supprimer mon compte", "Delete my account")}</Button>
      ) : (
        <form
          className="max-w-xl space-y-5 animate-fade-in"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <ul className="list-disc pl-5 space-y-1 text-sm text-zinc-300">
            <li>
              {tr(
                "Votre profil, vos playlists, commentaires, likes et abonnements seront effacés.",
                "Your profile, playlists, comments, likes and follows will be erased."
              )}
            </li>
            {isArtist && (
              <li>
                {tr(
                  "Vos mixes, leurs fichiers audio et les demandes de réservation reçues seront effacés.",
                  "Your mixes, their audio files and the booking requests you received will be erased."
                )}
              </li>
            )}
            <li>{tr("Les événements que vous avez créés seront effacés.", "The events you created will be erased.")}</li>
            <li>
              {tr(
                "Vos demandes de réservation seront effacées, sauf celles déjà acceptées : le DJ garde vos coordonnées pour la prestation.",
                "Your booking requests will be erased, except accepted ones: the DJ keeps your contact details for the event."
              )}
            </li>
          </ul>
          <div className="max-w-sm">
          <PasswordInput
            label={tr("Saisissez votre mot de passe pour confirmer", "Enter your password to confirm")}
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="danger" disabled={!password} isLoading={mutation.isPending}>{tr("Supprimer définitivement", "Delete permanently")}</Button>
            <Button type="button" variant="ghost" onClick={close} disabled={mutation.isPending}>{tr("Annuler", "Cancel")}</Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
