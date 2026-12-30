import { SUB_GENRES } from "@/app/(frontend)/lib/utils";
import type { OwnMix } from "@/types/api";

/** Limites acceptées par l'API pour les mots-clés d'un mix (lib/validations/mix.ts). */
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

/**
 * Mots-clés envoyés pour un mix. Le sous-genre choisi passe en premier : c'est
 * dans les mots-clés que le filtre d'Explorer le cherche.
 */
export function mixTags(subGenre: string | undefined, rawTags: string | undefined): string[] {
  const all = [subGenre ?? "", ...(rawTags ?? "").split(",")].map((tag) => tag.trim()).filter(Boolean);
  const lower = all.map((tag) => tag.toLowerCase());
  return all.filter((_, i) => lower.indexOf(lower[i]) === i);
}

/** Opération inverse, pour rouvrir un mix dans le formulaire. */
export function detailsFromMix(mix: Pick<OwnMix, "title" | "description" | "genre" | "mixType" | "tags">) {
  const [first = "", ...others] = mix.tags;
  const subGenre = SUB_GENRES[mix.genre]?.find((name) => name.toLowerCase() === first.toLowerCase()) ?? "";
  return {
    title: mix.title,
    description: mix.description ?? "",
    genre: mix.genre,
    mixType: mix.mixType,
    subGenre,
    tags: (subGenre ? others : mix.tags).join(", "),
  };
}
