import type { ArtistSummary, MixSummary, TrackSummary } from "@/types/api";
import type { PlaylistItem } from "@/app/(frontend)/lib/api/playlists";
import type { PlayerTrack } from "@/app/(frontend)/providers/player-provider";

/** Mix prêt pour le lecteur, ou null si son audio n'est pas encore disponible. */
export function mixToPlayerTrack(mix: MixSummary): PlayerTrack | null {
  if (!mix.audioUrl || !mix.artist) return null;
  return {
    id: mix.id, slug: mix.slug, title: mix.title, audioUrl: mix.audioUrl,
    coverUrl: mix.coverUrl, durationSec: mix.durationSec, artist: mix.artist, type: "mix",
  };
}

/** Morceau prêt pour le lecteur, ou null s'il n'est pas écoutable. */
export function trackToPlayerTrack(track: TrackSummary): PlayerTrack | null {
  if (!track.audioUrl || !track.artist) return null;
  return {
    id: track.id, slug: track.slug, title: track.title, audioUrl: track.audioUrl,
    coverUrl: track.coverUrl, durationSec: track.durationSec, artist: track.artist, type: "track",
  };
}

/** Mix le plus écouté d'un DJ, prêt pour le lecteur. */
export function topMixToPlayerTrack(artist: ArtistSummary): PlayerTrack | null {
  const mix = artist.topMix;
  if (!mix?.audioUrl) return null;
  return {
    id: mix.id, slug: mix.slug, title: mix.title, audioUrl: mix.audioUrl,
    coverUrl: mix.coverUrl || artist.avatarUrl, durationSec: mix.durationSec,
    artist: { id: artist.id, slug: artist.slug, stageName: artist.stageName, avatarUrl: artist.avatarUrl },
    type: "mix",
  };
}

/** Élément d'une playlist (mix ou morceau) prêt pour le lecteur. */
export function playlistItemToPlayerTrack(item: PlaylistItem): PlayerTrack | null {
  const content = item.mix ?? item.track;
  if (!content?.audioUrl) return null;
  return {
    id: content.id, slug: content.slug, title: content.title, audioUrl: content.audioUrl,
    coverUrl: content.coverUrl, durationSec: content.durationSec, artist: content.artist,
    type: item.mix ? "mix" : "track",
  };
}

/** Garde les seuls éléments écoutables d'une liste. */
export function playable(tracks: ReadonlyArray<PlayerTrack | null>): PlayerTrack[] {
  return tracks.filter((t): t is PlayerTrack => t !== null);
}
