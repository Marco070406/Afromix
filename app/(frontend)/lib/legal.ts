/**
 * Éditeur affiché sur les pages légales : une personne, tant que l'entreprise n'est pas créée.
 * À sa création, remplacer le nom et ajouter le numéro RCCM sur la page des mentions légales.
 */
export const PUBLISHER = {
  name: "Marc Leon LABOU",
  address: "Lomé, Togo",
} as const;

export const CONTACT_EMAIL = "afromix.contact@gmail.com";

/** Date de la dernière modification des textes, à changer avec eux. */
export const LEGAL_UPDATED_AT = "2026-12-31";

export const LEGAL_LINKS = [
  { href: "/legal", fr: "Mentions légales", en: "Legal notice" },
  { href: "/terms", fr: "Conditions générales", en: "Terms of service" },
  { href: "/privacy", fr: "Confidentialité", en: "Privacy" },
  { href: "/copyright", fr: "Droits d'auteur", en: "Copyright" },
] as const;
