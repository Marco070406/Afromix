"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { ApiError } from "@/app/(frontend)/lib/api/client";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;

/** Suppression définitive du compte par son titulaire. Masquée aux visiteurs et aux administrateurs. */
export function DeleteAccountSection() {
  const { tr } = useI18n();
  const { user, isAdmin, isArtist, logout, refresh } = useAuth();
  const router = useRouter();
  const ids = useId();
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

  if (!user || isAdmin) return null;

  return (
    <section aria-labelledby={`${ids}-title`} className="rounded-3xl bg-[#111318] border border-red-500/20 p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400">
          <Trash2 className="h-5 w-5" />
        </div>
        <div>
          <h2 id={`${ids}-title`} className="text-base font-bold text-white">{tr("Supprimer mon compte", "Delete my account")}</h2>
          <p className="text-xs text-zinc-400">{tr("Cette action est définitive.", "This cannot be undone.")}</p>
        </div>
      </div>

      {!isOpen ? (
        <button type="button" onClick={() => setIsOpen(true)} className="rounded-full border border-red-500/40 px-5 h-10 text-sm font-semibold text-red-300 hover:bg-red-500/10">
          {tr("Supprimer mon compte", "Delete my account")}
        </button>
      ) : (
        <form
          className="space-y-4"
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
          <div className="space-y-2">
            <label htmlFor={`${ids}-password`} className="text-sm font-semibold text-white">
              {tr("Saisissez votre mot de passe pour confirmer", "Enter your password to confirm")}
            </label>
            <input
              id={`${ids}-password`}
              type="password"
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full max-w-sm block rounded-xl bg-surface-2 border border-line px-3 h-11 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500/40"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!password || mutation.isPending}
              className="rounded-full bg-red-600 px-5 h-10 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {mutation.isPending ? tr("Suppression…", "Deleting…") : tr("Supprimer définitivement", "Delete permanently")}
            </button>
            <button type="button" onClick={close} disabled={mutation.isPending} className="rounded-full px-5 h-10 text-sm font-semibold text-zinc-300 hover:text-white">
              {tr("Annuler", "Cancel")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
