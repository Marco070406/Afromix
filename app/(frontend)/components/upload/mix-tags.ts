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
