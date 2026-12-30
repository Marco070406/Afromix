"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { SentInquiries } from "@/app/(frontend)/components/artists/sent-inquiries";
import { AccountEditForm } from "@/app/(frontend)/components/profile/account-edit-form";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button, buttonVariants } from "@/app/(frontend)/components/ui/button";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { IMAGE_ACCEPT, uploadErrorMessage, uploadImage } from "@/app/(frontend)/lib/upload-image";
import { countryName } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Photo de profil : enregistrée dès l'envoi, sans passer par « Modifier mes informations ». */
function useAvatarUpload() {
  const { tr } = useI18n();
  const { refresh } = useAuth();
  const [uploading, setUploading] = useState(false);

  const save = async (getUrl: () => Promise<string | null>, success: string, failure?: string) => {
    setUploading(true);
    try {
      await authApi.updateProfile({ avatarUrl: await getUrl() });
      await refresh();
      toast.success(success);
    } catch (err) {
      toast.error(failure ?? uploadErrorMessage(err, tr));
    } finally {
      setUploading(false);
    }
  };

  return {
    uploading,
    upload: (file: File) => save(async () => (await uploadImage(file, "avatars")).url, tr("Photo de profil mise à jour", "Profile photo updated")),
    remove: () => save(async () => null, tr("Photo de profil retirée", "Profile photo removed"), tr("Impossible de retirer la photo", "Could not remove the photo")),
  };
}

function AccountIdentity() {
  const { tr } = useI18n();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploading, upload, remove } = useAvatarUpload();
  const name = user?.profile?.displayName || tr("Utilisateur AfroMix", "AfroMix user");
  const avatarUrl = user?.profile?.avatarUrl;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <span className="relative">
        <Avatar key={avatarUrl} src={avatarUrl} name={name} size={112} className="h-24 w-24 text-4xl sm:h-28 sm:w-28" />
        {uploading && (
          <span role="status" aria-label={tr("Envoi de la photo", "Uploading the photo")} className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-2xl font-extrabold text-white [font-stretch:84%] sm:text-3xl">{name}</p>
        <p className="truncate text-sm text-muted">{user?.email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
            <Camera className="h-4 w-4" />
            {avatarUrl ? tr("Changer la photo", "Change photo") : tr("Ajouter une photo", "Add a photo")}
          </Button>
          {avatarUrl && <Button variant="ghost" size="sm" disabled={uploading} onClick={remove}>{tr("Retirer", "Remove")}</Button>}
        </div>
        <p className="mt-2 text-xs text-subtle">{tr("JPEG, PNG ou WebP, 10 Mo maximum", "JPEG, PNG or WebP, 10 MB max")}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permet de reprendre le même fichier
          if (file) void upload(file);
        }}
      />
    </div>
  );
}

function AccountDetails({ onEdit }: { onEdit: () => void }) {
  const { language, tr } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const profile = user?.profile;
  const country = profile?.country ? countryName(profile.country, language) : null;
  const role = user?.role === "ARTIST" ? tr("DJ ou artiste", "DJ or artist") : user?.role === "ADMIN" ? tr("Administration", "Administrator") : tr("Auditeur", "Listener");
  const missing = <span className="text-subtle">{tr("Non renseigné", "Not set")}</span>;

  const resendVerification = async () => {
    if (!user?.email) return;
    try {
      await authApi.resendVerification(user.email);
      toast.success(tr("Code de vérification envoyé", "Verification code sent"));
      router.push(`/verify-email?email=${encodeURIComponent(user.email)}`);
    } catch {
      toast.error(tr("Impossible d'envoyer l'e-mail", "Could not send the email"));
    }
  };

  const rows: Array<{ label: string; value: React.ReactNode }> = [
    { label: tr("Type de compte", "Account type"), value: role },
    {
      label: tr("Adresse e-mail", "Email address"),
      value: user?.emailVerified ? tr("Confirmée", "Confirmed") : (
        <button type="button" onClick={resendVerification} className="font-semibold text-gold underline underline-offset-4 hover:text-white">
          {tr("À confirmer : recevoir un code", "Not confirmed: get a code")}
        </button>
      ),
    },
    { label: tr("Lieu", "Location"), value: [profile?.city, country].filter(Boolean).join(", ") || missing },
    {
      label: tr("Site web", "Website"),
      value: profile?.website
        ? <a href={profile.website} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-4 hover:text-purple-300">{profile.website.replace(/^https?:\/\//, "")}</a>
        : null,
    },
    { label: tr("À propos", "About"), value: profile?.bio || missing },
  ];

  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-white">{tr("Mes informations", "My information")}</h2>
        <Button variant="secondary" size="sm" onClick={onEdit}>{tr("Modifier", "Edit")}</Button>
      </div>
      <dl className="mt-3 border-b border-line">
        {rows.filter((r) => r.value).map((row) => (
          <div key={row.label} className="grid gap-x-6 gap-y-1 border-t border-line py-3.5 sm:grid-cols-[12rem_1fr]">
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd className="min-w-0 whitespace-pre-line text-sm text-white">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Onglet « Compte » du profil. */
export function AccountPanel() {
  const { tr } = useI18n();
  const { user, logout, isArtist } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success(tr("Vous êtes déconnecté", "You're logged out"));
    router.push("/");
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-10">
        <AccountIdentity />
        {editing ? <AccountEditForm onClose={() => setEditing(false)} /> : <AccountDetails onEdit={() => setEditing(true)} />}
        <SentInquiries />
      </div>
      <aside className="space-y-3">
        {!isArtist && (
          <div className="rounded-2xl bg-surface p-5">
            <h2 className="text-xl font-bold text-white">{tr("Vous êtes DJ ?", "Are you a DJ?")}</h2>
            <p className="mt-2 text-sm text-muted">
              {tr("Publiez vos mixes, suivez vos écoutes et recevez des demandes de booking.", "Publish your mixes, track your plays and receive booking requests.")}
            </p>
            <Link href="/register?role=artist" className={buttonVariants({ className: "mt-5 w-full" })}>{tr("Créer un profil DJ", "Create a DJ profile")}</Link>
          </div>
        )}
        {isArtist && <Link href="/dashboard" className={buttonVariants({ variant: "secondary", className: "w-full" })}>{tr("Ouvrir l'espace DJ", "Open the DJ area")}</Link>}
        {user?.role === "ADMIN" && <Link href="/admin" className={buttonVariants({ variant: "secondary", className: "w-full" })}>{tr("Ouvrir l'administration", "Open administration")}</Link>}
        <Link href="/settings" className={buttonVariants({ variant: "secondary", className: "w-full" })}>{tr("Réglages", "Settings")}</Link>
        <Button variant="ghost" onClick={handleLogout} className="w-full">
          <LogOut className="h-4 w-4" />
          {tr("Se déconnecter", "Log out")}
        </Button>
      </aside>
    </div>
  );
}
