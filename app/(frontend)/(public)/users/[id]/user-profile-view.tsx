"use client";

import Image from "next/image";
import Link from "next/link";
import { ListMusic, MapPin, CalendarDays, Users } from "lucide-react";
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
  const initial = profile.displayName.trim().charAt(0).toUpperCase() || "A";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <header className="flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
        <div className="relative h-28 w-28 rounded-full overflow-hidden flex-shrink-0 ring-4 ring-white/10 shadow-xl shadow-purple-900/30">
          {profile.avatarUrl ? (
            <Image src={profile.avatarUrl} alt={profile.displayName} fill className="object-cover" sizes="112px" />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-600 text-4xl font-bold text-white">
              {initial}
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-xs uppercase tracking-widest text-zinc-500">{tr("Auditeur", "Listener")}</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white break-words">{profile.displayName}</h1>
          <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-zinc-400">
            {profile.location && (
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{profile.location}</span>
            )}
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {tr(`Membre depuis ${since}`, `Member since ${since}`)}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {tr(`${profile.followingCount} abonnement${profile.followingCount > 1 ? "s" : ""}`, `Following ${profile.followingCount}`)}
            </span>
          </div>
          {profile.bio && <p className="text-sm text-zinc-300 max-w-2xl whitespace-pre-line">{profile.bio}</p>}
        </div>
        <div className="sm:ml-auto">
          <ReportButton targetType="USER" targetId={profile.id} targetLabel={profile.displayName} ownerId={profile.id} />
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">{tr("Playlists publiques", "Public playlists")}</h2>
        {profile.playlists.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {tr("Aucune playlist publique pour le moment.", "No public playlists yet.")}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.playlists.map((playlist) => (
              <Link
                key={playlist.id}
                href={`/playlists/${playlist.id}`}
                className="group flex items-center gap-4 p-3.5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.10] transition-all"
              >
                <div className="relative h-14 w-14 rounded-xl overflow-hidden flex-shrink-0">
                  {playlist.coverUrl ? (
                    <Image src={playlist.coverUrl} alt={playlist.title} fill className="object-cover" sizes="56px" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-purple-600/60 to-pink-600/60">
                      <ListMusic className="h-5 w-5 text-white/80" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate group-hover:text-purple-300 transition-colors">
                    {playlist.title}
                  </p>
                  {playlist.description && <p className="text-xs text-zinc-500 truncate">{playlist.description}</p>}
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {tr(`${playlist.itemCount} titre${playlist.itemCount > 1 ? "s" : ""}`, `${playlist.itemCount} track${playlist.itemCount !== 1 ? "s" : ""}`)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
