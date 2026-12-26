"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button, buttonVariants } from "@/app/(frontend)/components/ui/button";
import { VerifiedBadge } from "@/app/(frontend)/components/ui/verified-badge";
import { artistsApi } from "@/app/(frontend)/lib/api/artists";
import { IMAGE_ACCEPT, uploadErrorMessage, uploadImage } from "@/app/(frontend)/lib/upload-image";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type ImageKind = "avatar" | "banner";

interface DjProfileHeaderProps {
  slug: string;
  stageName: string;
  verified: boolean;
  avatarUrl: string | null;
  bannerUrl: string | null;
}

/** Bannière et photo du DJ : envoyées puis enregistrées sur le profil immédiatement. */
export function DjProfileHeader({ slug, stageName, verified, avatarUrl, bannerUrl }: DjProfileHeaderProps) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState<ImageKind | null>(null);
  const inputs = { avatar: useRef<HTMLInputElement>(null), banner: useRef<HTMLInputElement>(null) };

  const upload = async (file: File, kind: ImageKind) => {
    setUploading(kind);
    try {
      const { key } = await uploadImage(file, kind === "avatar" ? "avatars" : "banners");
      if (kind === "avatar") await artistsApi.confirmAvatar(slug, key);
      else await artistsApi.confirmBanner(slug, key);
      toast.success(kind === "avatar" ? tr("Photo de profil mise à jour", "Profile photo updated") : tr("Bannière mise à jour", "Banner updated"));
      queryClient.invalidateQueries({ queryKey: ["my-artist-profile"] });
      queryClient.invalidateQueries({ queryKey: ["artist", slug] });
    } catch (err) {
      toast.error(uploadErrorMessage(err, tr));
    } finally {
      setUploading(null);
    }
  };

  const fileInput = (kind: ImageKind) => (
    <input
      ref={inputs[kind]}
      type="file"
      accept={IMAGE_ACCEPT}
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // permet de reprendre le même fichier
        if (file) void upload(file, kind);
      }}
    />
  );

  return (
    <header className="mb-8">
      <div className="relative h-36 overflow-hidden rounded-2xl bg-surface-2 sm:h-52">
        {bannerUrl && <Image src={bannerUrl} alt="" fill sizes="(min-width: 1024px) 80vw, 100vw" className="object-cover" />}
        <Button
          size="sm" variant="secondary" isLoading={uploading === "banner"} disabled={uploading !== null}
          onClick={() => inputs.banner.current?.click()} className="absolute right-3 top-3"
        >
          {uploading !== "banner" && <Camera className="h-4 w-4" />}
          {bannerUrl ? tr("Changer la bannière", "Change banner") : tr("Ajouter une bannière", "Add a banner")}
        </Button>
        {fileInput("banner")}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6 sm:px-6">
        <Avatar key={avatarUrl} src={avatarUrl} name={stageName || "DJ"} size={144} className="-mt-12 h-28 w-28 text-4xl ring-4 ring-bg sm:-mt-14 sm:h-36 sm:w-36" />
        {fileInput("avatar")}
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-3xl font-extrabold leading-tight text-white">
            <span className="min-w-0 break-words">{stageName || tr("Votre nom de scène", "Your stage name")}</span>
            {verified && <VerifiedBadge />}
          </h2>
          <p className="truncate text-sm text-muted">
            {(process.env.NEXT_PUBLIC_APP_URL ?? "https://afromix.vercel.app").replace(/^https?:\/\//, "")}/artists/{slug}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" isLoading={uploading === "avatar"} disabled={uploading !== null} onClick={() => inputs.avatar.current?.click()}>
            {avatarUrl ? tr("Changer la photo", "Change photo") : tr("Ajouter une photo", "Add a photo")}
          </Button>
          <Link href={`/artists/${slug}`} target="_blank" className={buttonVariants({ size: "sm", variant: "outline" })}>
            {tr("Voir ma page publique", "View my public page")}
          </Link>
        </div>
      </div>
    </header>
  );
}
