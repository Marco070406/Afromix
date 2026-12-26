"use client";

import Link from "next/link";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { PlaylistCover } from "@/app/(frontend)/components/playlists/playlist-cover";
import { SectionHeader } from "@/app/(frontend)/components/ui/page-header";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { ReportButton } from "@/app/(frontend)/components/reports/report-button";

export interface PublicUserPlaylist {
  id: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  itemCount: number;
}

export interface PublicUserProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  /** Date ISO de création du compte */
  memberSince: string;
  followingCount: number;
  playlists: PublicUserPlaylist[];
}

export function UserProfileView({ profile }: { profile: PublicUserProfile }) {
  const { tr, language } = useI18n();
  const since = new Date(profile.memberSince).toLocaleDateString(language === "en" ? "en-GB" : "fr-FR", {
    month: "long",
    year: "numeric",
  });
  const facts = [
    profile.location,
    tr(`membre depuis ${since}`, `member since ${since}`),
    tr(`${profile.followingCount} abonnement${profile.followingCount > 1 ? "s" : ""}`, `following ${profile.followingCount}`),
  ].filter(Boolean).join(", ");

  return (
    <div className="page">
      <header className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
        <Avatar src={profile.avatarUrl} name={profile.displayName} size={144} priority className="h-28 w-28 text-5xl sm:h-36 sm:w-36" />
        <div className="min-w-0 flex-1">
          <h1 className="type-poster break-words text-5xl text-white sm:text-7xl">{profile.displayName}</h1>
          <p className="mt-3 text-sm text-muted first-letter:uppercase sm:text-base">{facts}</p>
          {profile.bio && <p className="mt-2 max-w-[60ch] whitespace-pre-line text-zinc-200">{profile.bio}</p>}
        </div>
        <ReportButton targetType="USER" targetId={profile.id} targetLabel={profile.displayName} ownerId={profile.id} />
      </header>

      <section>
        <SectionHeader title={tr("Playlists publiques", "Public playlists")} />
        {profile.playlists.length === 0 ? (
          <p className="text-muted">{tr("Aucune playlist publique pour le moment.", "No public playlists yet.")}</p>
        ) : (
          <ul className="grid gap-x-10 border-b border-line lg:grid-cols-2">
            {profile.playlists.map((playlist) => (
              <li key={playlist.id} className="border-t border-line">
                <Link href={`/playlists/${playlist.id}`} className="group flex items-center gap-4 py-3">
                  <PlaylistCover src={playlist.coverUrl} size={72} className="h-[72px] w-[72px]" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-bold text-white underline-offset-4 group-hover:underline">{playlist.title}</span>
                    {playlist.description && <span className="block truncate text-sm text-muted">{playlist.description}</span>}
                    <span className="block text-sm text-subtle">
                      {tr(`${playlist.itemCount} titre${playlist.itemCount > 1 ? "s" : ""}`, `${playlist.itemCount} track${playlist.itemCount !== 1 ? "s" : ""}`)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
